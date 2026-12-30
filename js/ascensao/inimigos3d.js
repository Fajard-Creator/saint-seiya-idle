/* KLEOS — Ascensão 3D, v0.14: cada monstro luta do seu jeito, projéteis, esquiva perfeita e postura dos chefes.
   - Golpe próprio por monstro (campo `ia` em A3D.mobs), sempre sinalizado no chão antes de acertar.
   - Projéteis (orbe do sacerdote): seguem o Hades até passarem por ele; a espada, as correntes e o especial os desfazem.
   - Esquiva perfeita: esquivar no último instante antes de um golpe (ou com um orbe colado) deixa os inimigos
     em câmera lenta por um momento, e o próximo golpe do Hades sai crítico e mais forte.
   - Postura (subchefe e chefe): cada acerto enche a barra; cheia, o chefe cambaleia, para de atacar e sofre mais dano.
   - Escudo do hoplita: os golpes comuns do combo batem no escudo; o 3º golpe, as correntes, o especial e o
     contra-ataque passam. Também dá para acertá-lo enquanto ele ataca.
   Todos os números são provisórios (servem para sentir o combate, não são o balanceamento final). */

/* golpe de cada monstro comum; d = distância até o alvo (v0.21: o herói que ele escolheu), (fx, fz) = direção até ele */
function a3dGolpeMob(J, e, fx, fz, d){
  const b = e.b, H = e.alvo && !e.alvo.caido ? e.alvo : J.h, ia = b.ia || 'corte';
  const cone = (r, ang, mult, o = {}) => Object.assign({tipo:'cone', x:e.x, z:e.z, fx, fz, r, ang, mult, prep:b.prep}, o);
  const linha = (comp, larg, mult, dash, o = {}) => Object.assign({tipo:'linha', x:e.x, z:e.z, fx, fz, comp, larg, mult, prep:b.prep, dash}, o);
  /* alvo no chão perto do Hades, sem passar do alcance de quem ataca */
  const noHades = (max) => { const k = Math.min(1, max / (d || 1)); return {x:e.x + (H.x - e.x) * k, z:e.z + (H.z - e.z) * k}; };
  if (typeof a3BestaGolpe === 'function'){ const g = a3BestaGolpe(J, e, ia, fx, fz, d, cone, linha, noHades); if (g) return g; }   /* v1.58: bestas3d.js */
  switch (ia){
    case 'bote': return linha(4.6, .75, 1.1, 16);                                  /* lobo: bote rápido em linha */
    case 'lanca': return linha(3.6, .55, 1.2, 9);                                  /* hoplita: estocada curta */
    case 'pisao': return {tipo:'circulo', x:e.x, z:e.z, r:2.7, mult:1.3, prep:b.prep, forte:true, cor:'#ffb04a'};   /* autômato: pisão em volta */
    case 'pulo': { const p = noHades(4.2); return {tipo:'circulo', x:p.x, z:p.z, r:1.7, mult:1.1, prep:b.prep * 1.25, salto:true, altSalto:1.8}; }   /* sátiro: salta sobre o Hades */
    case 'lepus': {   /* v1.22: Rei Lépus — salto que esmaga, pisoteio em volta e bote curto, nessa ordem (PROVISÓRIO) */
      const ciclo = e.cicloLepus || 0; e.cicloLepus = (ciclo + 1) % 3;
      if (ciclo === 0 || (ciclo === 2 && d > 5)){ const p = noHades(7.5); return {tipo:'circulo', x:p.x, z:p.z, r:2.7, mult:1.5, prep:b.prep * 1.35, forte:true, salto:true, altSalto:3.4, cor:'#e0a040', corDecal:0xb8621c}; }
      if (ciclo === 1) return {tipo:'circulo', x:e.x, z:e.z, r:3.3, mult:1.25, prep:b.prep, forte:true, cor:'#ffa020', corDecal:0xe88a12};
      return linha(5.2, .9, 1.15, 14, {corDecal:0xa85418});
    }
    case 'mergulho': return d < 2.2 ? cone(2.1, 1.4, .9) : linha(Math.min(8, d + 1.6), .8, 1, 24, {sobe:true});   /* harpia: sobe e mergulha */
    case 'olhar': return d < 2.3 ? cone(2.5, 1.9, 1, {cauda:true})                 /* górgona: cauda de perto, olhar de longe */
      : cone(7, .5, .6, {prep:b.prep, petrifica:1.8, corDecal:0xa8d84a});
    case 'orbe': return {tipo:'orbe', x:e.x, z:e.z, fx, fz, mult:1.1, prep:b.prep};  /* sacerdote: orbe que persegue */
    case 'clava': {
      const alcance=b.alt*.71;
      if(!fx&&!fz){fx=Math.sin(e.m3?.giro||0);fz=Math.cos(e.m3?.giro||0);}
      const ciclo=e.cicloClava||0;
      e.cicloClava=(ciclo+1)%3;
      if(ciclo===1)return cone(b.alt*.82,1.98,1.35,{lateral:true,prep:b.prep*.84,corDecal:0xe26823});
      return {tipo:'circulo',x:e.x+fx*alcance,z:e.z+fz*alcance,fx,fz,
        r:b.alt*.48,mult:1.7,prep:b.prep,forte:true,clava:true,cor:'#c9a27a'};
    }
    default: return cone(b.alc + .3, 1.4, 1);                                      /* esqueleto e outros: corte em leque */
  }
}

/* desfaz um golpe em preparação (inimigo atordoado no meio): some a marca, o brilho da carga */
function a3dCancelarGolpe(J, e){
  const g = e.golpe;
  if (g){ if (g.mira) g.mira.visible=false; if (g.decal) g.decal.visible = false; if (g.carga) g.carga.visible = false;
  }
  /* C3PO frente B: não zera altSalto — quem foi interrompido em salto desce pela
     queda suave de a3dVisualInimigo em vez de teleportar para o chão. */
  e.golpe = null; e.estado = 'andar'; e.salto = null;
}

/* durante a preparação: subida da harpia (o resto já é feito em a3dInimigos) */
/* v1.50: O GOLPE CHEGA NO CORPO. O dano continua no fim do aviso, na mesma área; o que muda é onde a criatura está nessa hora.
   Bote, estocada e mergulho atravessam a linha no fim da preparação e tocam o alvo no instante do dano (antes o dano saía e só
   depois o corpo corria). Corte e cabeçada dão um passo curto se o alvo ficou além do braço. toque = do centro da criatura ao do herói. */
const A3D_TOQUE = {esqueleto:1.2, hoplita:1.75, lobo:1.35, satiro:.8, sacerdote:1.2, automato:1.9, harpia:.95, gorgona:1.6, ciclope:2.4, lepus:1.7, lebre:.8, quimera:3, minotauro:2.2};
const A3D_CHEGADA = {bote:.24, mergulho:.26, lanca:.17, lepus:.26, carga:.24, ortro:.24, centauro:.30, piton:.17, passo:.15};
function a3dToque(e){ const t = e.b.toque || A3D_TOQUE[e.sub ? 'minotauro' : e.tipo] || e.b.alt * .6; return t * (e.elite ? 1.2 : 1); }
function a3dChegada(J, e, g){
  if (g.salto || g.varre || g.petrifica || e.sub || e.b.tita || g.fx == null || g.tipo !== 'linha' && !(g.tipo === 'cone' && !e.chefe)) return;
  const reta = g.tipo === 'linha', dur = Math.min(reta ? A3D_CHEGADA[e.b.ia] || A3D_CHEGADA.carga : A3D_CHEGADA.passo, g.prep * .5), k = (e.t - (g.prep - dur)) / dur; if (k <= 0) return;
  if (!g.cheg){ const H = e.alvo && !e.alvo.caido ? e.alvo : J.h, f = (H.x - e.x) * g.fx + (H.z - e.z) * g.fz, l = Math.abs((H.x - e.x) * g.fz - (H.z - e.z) * g.fx), tq = a3dToque(e), pega = f > 0 && (reta ? l < g.larg + .45 && f < g.comp + .3 : f < g.r + .3); g.cheg = {k:0, s:reta ? pega ? Math.max(0, f - tq) : g.comp * .7 : pega ? Math.max(0, Math.min(.9, f - tq)) : 0, pega, pula:reta && !e.voa && /^(bote|lepus|ortro|centauro)$/.test(e.b.ia)}; g.avancou = reta ? g.cheg.s : null; g.pegou = pega; }
  const C = g.cheg, q = Math.min(1, k), s = q * q * (3 - 2 * q) * .35 + q * q * .65, d = (s - C.k) * C.s; C.k = s; e.x += g.fx * d; e.z += g.fz * d; if (C.pula && C.s > .7) e.altSalto = Math.sin(Math.min(1, q * 1.02) * Math.PI) * Math.min(.5, .14 * C.s);
}
/* o corpo que apanha mostra de onde veio: marca no peito, do lado do golpe, e um passo curto na direção da força */
function a3dContatoHeroi(J, e, H, g){
  if (g.prende) H.preso = Math.max(H.preso || 0, g.prende);   /* a pinça segura um instante */
  if (J.sutil) return; const G = typeof g3 === 'function' && g3(J), dx = H.x - e.x, dz = H.z - e.z, d = Math.hypot(dx, dz) || 1, M = e.m3; if (!g.forte){ H.vx += dx / d * 2.2; H.vz += dz / d * 2.2; } if (M && M.mo){ M.mo[15] -= 1.4 * M.E; M.mo[1] -= 1.6; }   /* a criatura sente a batida que deu */
  if (!G) return; const id = g3Cor(G, J.dominioTema && !e.chefe && !e.sub ? J.dominioTema.brilho : M && M.D ? M.D.brasa : 0xffb070), lado = g.lateral || g.encadeada ? -1 : 1, D = g3n(dx / d + dz / d * .5 * lado, g.sobe || g.clava || g.salto ? -.5 : .2, dz / d - dx / d * .5 * lado), p = {x:H.x - dx / d * .28, y:(H.y || 0) + (e.b.alt < 1.6 ? .9 : 1.25), z:H.z - dz / d * .28};
  g3P(G, 'corte', id, p.x, p.y, p.z, {v:[D[0] * .02, D[1] * .02, D[2] * .02], tam:g.forte ? .42 : .28, dur:.14, alonga:2.8}); g3Solta(G, id, p, [D[0] * .8, .25, D[2] * .8], H === J.h ? 8 : 4, .8, .5, (H.y || 0) + .04);
}
function a3dPrepIA(J, e){
  const g = e.golpe; if (!g) return;
  a3dChegada(J, e, g);
  if (g.carga && g.carga.visible && e.m3?.idx?.arma != null) e.m3.ponta.getWorldPosition(g.carga.position);   /* v1.50: a luz nasce no cajado */
  // O orbe persegue o alvo até o lançamento. A marca usa a mesma
  // referência de a3dDisparar, inclusive se outro herói assumir.
  if(g.mira&&g.tipo!=='invocar'){
    const a=g.alvo||(e.alvo&&!e.alvo.caido?e.alvo:J.h);
    g.mira.position.set(a.x,a3dChao(J,a.z)+.04,a.z);
  }
}

/* Geometria compartilhada das lascas de impacto. */
function a3dGeoPedra(J){
  if (J.geoPedra) return J.geoPedra;
  const g = new THREE.IcosahedronGeometry(.62, 1), P = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++){ v.fromBufferAttribute(P, i);
    const n = .78 + .3 * Math.abs(Math.sin(v.x * 7.1 + v.y * 3.3) * Math.cos(v.z * 5.7 - v.y * 2.1));
    v.multiplyScalar(n); v.y *= .82; P.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return J.geoPedra = g;
}
/* no instante do golpe: o que é próprio de cada tipo (orbe, clava, salto pequeno) */
// Um traço curto acompanha o contato. Os demais ataques já têm efeitos
// próprios (orbe, aterrissagem, clava, olhar e pisada).
function a3dRastroMob(J,e,g){
  if(!e.m3?.gesto || J.sutil || g.fx==null)return;
  const reta=g.tipo==='linha';
  if((!reta && g.tipo!=='cone') || g.petrifica || g.sopra || g.ato)return;
  const T=THREE,p=[],idx=[],lanca=e.tipo==='hoplita';
  const r=reta?g.comp:g.r, altura=e.voa?1.17:g.cauda ? .48 : e.b.alt*.53;
  const n=12;
  for(let i=0;i<=n;i++){
    const t=i/n, a=(t-.5)*(g.ang||0),w=Math.sin(t*Math.PI)*.068;
    const y=altura+(g.cauda ? .07 : .25)*(1-t*2);
    const x=reta?-.16*(1-t):Math.sin(a)*r*.87;
    const z=reta ? .32+(r-.32)*t:Math.cos(a)*r*.87;
    p.push(x-w,y-w,z-w,x+w,y+w,z+w);
    if(i){const k=i*2;idx.push(k-2,k-1,k,k,k-1,k+1);}
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(idx);
  const o=new T.Mesh(geo,new T.MeshBasicMaterial({color:lanca?0xffe3a2:g.cauda?0xb6da78:0xffc58d,
    side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  o.position.set(g.x,e.y,g.z);o.rotation.y=Math.atan2(g.fx,g.fz);
  J.cena.add(o);J.efeitos.push({o,t:0,dur:.15,rastroMob:true});
}

function a3dAtaqueIA(J, e){
  const g = e.golpe; if (!g) return;
  if(g.tipo==='curar'||g.tipo==='invocar')return a3ConcluirRitual(J,e,g);
  if(g.tipo==='orbe'&&e.tipo==='sacerdote')e.orbePronto=true;
  if(g.mira)g.mira.visible=false;
  a3dRastroMob(J,e,g);
  if (g.tipo === 'orbe'){ if (g.carga) g.carga.visible = false; a3dDisparar(J, e); }
  if (g.tipo === 'chuva'){ if (g.carga) g.carga.visible = false; a3dChuvaBrasas(J, e, g); }
  if (g.clava){
    a3dPoeira(J, g.x, g.z, 9, 1, {cor:0x6e6258}); a3dOnda(J, g.x, g.z, 0xc9a27a, g.r * 1.3, .45); }
}

/* brilho que cresce no cajado durante a preparação do orbe */
function a3dCarga(J, e, cor = 0x9a88ff){
  if (!J.texPoeira) a3dPoeira(J, 0, 0, 0, 0);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({map:J.texPoeira, color:cor, transparent:true, opacity:.3, depthWrite:false, blending:THREE.AdditiveBlending}));
  sp.position.set(e.x - (e.rosto || 1) * e.b.alt * .2, e.y + e.b.alt * .78, e.z); sp.scale.set(.4, .4, 1); J.cena.add(sp);
  J.efeitos.push({o:sp, t:0, dur:e.golpe.prep, carga:true, base:1.3});
  return sp;
}

/* ---------- projéteis ---------- */
function a3dDisparar(J, e){
  if (!J.texPoeira) a3dPoeira(J, 0, 0, 0, 0);
  const mat = (cor, op) => new THREE.SpriteMaterial({map:J.texPoeira, color:cor, transparent:true, opacity:op, depthWrite:false, blending:THREE.AdditiveBlending});
  const o = new THREE.Sprite(mat(0x7a66ff, .95)), n = new THREE.Sprite(mat(0xc8b8ff, .9));
  o.scale.set(1.3, 1.3, 1); n.scale.set(.42, .42, 1); J.cena.add(o); J.cena.add(n);
  const H = e.alvo && !e.alvo.caido ? e.alvo : J.h, bx = e.m3?.idx?.arma != null && e.m3.vivoT > 0 ? e.m3.ponta.getWorldPosition(new THREE.Vector3()) : null, x = bx ? bx.x : e.x - (e.rosto || 1) * e.b.alt * .2, z = bx ? bx.z : e.z;
  J.projeteis.push({o, n, x, z, alvo:H, ang:Math.atan2(H.x - x, H.z - z), vel:4.6, giro:1.7, vida:4.5, raio:.55, t:0, rastro:0,
    mult:e.golpe.mult, fonte:{atk:e.atk, x:e.x, z:e.z}});
  if (typeof SOM === 'object') SOM.ataque('monstro:sacerdote', 'ativa', {intervalo:120});
}
function a3dEstourar(J, p, rebatido, quem = J.h){
  J.cena.remove(p.o); J.cena.remove(p.n); p.o.material.dispose(); p.n.material.dispose();
  a3dFx(J, 'vfx/neutro-explosao', rebatido ? '#c8f0ff' : '#8f7bff', new THREE.Vector3(p.x, p.o.position.y, p.z), rebatido ? 1.4 : 1.8, .32);
  if (rebatido){ quem.energia = Math.min(100, quem.energia + 6); if (typeof som === 'function') som('metal', {intervalo:60}); }
}
function a3dProjeteis(J, dt){
  for (let i = J.projeteis.length - 1; i >= 0; i--){
    const p = J.projeteis[i]; p.vida -= dt; p.t += dt;
    const H = p.alvo && !p.alvo.caido ? p.alvo : J.h;   /* v0.21: persegue quem foi mirado */
    const dx = H.x - p.x, dz = H.z - p.z, d = Math.hypot(dx, dz), sx = Math.sin(p.ang), sz = Math.cos(p.ang);
    /* persegue até passar pelo Hades; depois segue reto (esquivar para o lado funciona) */
    if (dx * sx + dz * sz < 0) p.giro = 0;
    if (p.giro){ let da = Math.atan2(dx, dz) - p.ang; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; p.ang += Math.max(-p.giro * dt, Math.min(p.giro * dt, da)); }
    p.x += Math.sin(p.ang) * p.vel * dt; p.z += Math.cos(p.ang) * p.vel * dt;
    const y = a3dChao(J, Math.max(0, Math.min(J.fimZ, p.z))) + 1.1 + Math.sin(p.t * 6) * .08, pul = 1 + Math.sin(p.t * 18) * .12;
    p.o.position.set(p.x, y, p.z); p.n.position.set(p.x, y, p.z); p.o.scale.set(1.3 * pul, 1.3 * pul, 1);
    p.rastro -= dt; if (p.rastro <= 0 && dt > 0){ p.rastro = .05;
      const r = new THREE.Sprite(new THREE.SpriteMaterial({map:J.texPoeira, color:0x5a48d0, transparent:true, opacity:.7, depthWrite:false, blending:THREE.AdditiveBlending}));
      r.position.set(p.x, y, p.z); r.scale.set(.8, .8, 1); J.cena.add(r); J.efeitos.push({o:r, t:0, dur:.32, cresce:.3, base:.8, prop:1, gira:0, solto:true}); }
    let fim = p.vida <= 0;
    if (!fim) for (const A of (typeof a3dHerois === 'function' ? a3dHerois(J) : [J.h])){ if (A === J.h && p.esquivado) continue;
      if (Math.hypot(A.x - p.x, A.z - p.z) < p.raio + .45 && A.inv <= 0){ a3dSofrer(J, p.mult, p.fonte, {}, A); fim = true; break; } }
    if (fim){ a3dEstourar(J, p, false); J.projeteis.splice(i, 1); }
  }
}
/* espada, correntes e especial desfazem os orbes ao alcance (cone = {fx, fz, ang} para o corte) */
function a3dDesfazerProjeteis(J, raio, cone, H = J.h){
  let n = 0;
  for (let i = J.projeteis.length - 1; i >= 0; i--){
    const p = J.projeteis[i], dx = p.x - H.x, dz = p.z - H.z, d = Math.hypot(dx, dz); if (d > raio) continue;
    if (cone && d > .5 && Math.acos(Math.max(-1, Math.min(1, (dx * cone.fx + dz * cone.fz) / d))) > cone.ang) continue;
    a3dEstourar(J, p, true, H); J.projeteis.splice(i, 1); n++;
  }
  return n;
}

/* ---------- esquiva perfeita ---------- */
// O HUD apenas consulta. Só a esquiva do líder consome as ameaças.
const A3_CONTRA_SEGUNDOS = 3;
function a3JanelaPerfeita(J, consumir=false){
  const H=J.h;
  let encontrou=false;
  for(const e of J.inimigos){
    const g=e.golpe;
    if(!e.vivo || e.estado!=='prep' || !g || g.esquivado || g.tipo==='orbe') continue;
    if(g.prep-e.t<.34 && a3dNaArea(e,H.x,H.z,.35)){
      if(!consumir)return true;
      g.esquivado=encontrou=true;
    }
  }
  for(const p of J.projeteis){
    if(!p.esquivado && Math.hypot(p.x-H.x,p.z-H.z)<1.8){
      if(!consumir)return true;
      p.esquivado=encontrou=true;
    }
  }
  if(J.perigos)for(const p of J.perigos){
    if(!p.esquivado && p.prep-p.t<.34 && Math.hypot(p.x-H.x,p.z-H.z)<p.r+.35){
      if(!consumir)return true;
      p.esquivado=encontrou=true;
    }
  }
  return encontrou;
}
function a3dEsquivaPerfeita(J){
  if(!a3JanelaPerfeita(J,true))return false;
  const H=J.h;
  J.lento = .9; H.contra = A3_CONTRA_SEGUNDOS; H.inv = Math.max(H.inv, .55); H.energia = Math.min(100, H.energia + 15); J.perfeitas = (J.perfeitas || 0) + 1;
  a3dAviso('Esquiva perfeita', 900, 'perfeita'); a3dOnda(J, H.x, H.z, 0xf3dc9a, 3.4, .5);   /* v1.05: dourado (era verde-azulado) */
  if (typeof som === 'function') som('magia', {intervalo:200});
  J.ov.classList.add('lento'); a3dDica(J, 'saida');
  return true;
}

/* ---------- postura (subchefe e chefe) ---------- */
const A3D_POSTURA_TITA = {janela:.5, pedra:.07};   /* v1.00: quanto cada acerto enche a postura do colosso (PROVISÓRIO) */
function a3dPostura(J, e, mult, o){
  if (!(e.chefe || e.sub) || e.quebra > 0 || e.invul > 0 || !e.vivo) return;
  /* v1.00: no colosso a postura enche de verdade só batendo no núcleo exposto (janela); na pedra, quase nada (PROVISÓRIO) */
  const kTita = e.b.tita ? (J.solar && J.solar.janela && J.solar.janela.t > 0 ? A3D_POSTURA_TITA.janela : A3D_POSTURA_TITA.pedra) : 1;
  e.post = (e.post || 0) + kTita * (o.postura != null ? o.postura : mult * 4.5 * (o.forte ? 1.6 : 1)); e.postT = 1.6;
  if (e.post < 100) return;
  e.post = 0; e.quebra = 3; e.stun = Math.max(e.stun, 3); a3dCancelarGolpe(J, e); J.quebras = (J.quebras || 0) + 1;
  a3dAviso('Postura quebrada!', 1300, 'quebra'); /* v1.05: sem repetir o nome (já está na barra do chefe) */ a3dTremor(J, .55); J.parado = Math.max(J.parado, .12);
  a3dOnda(J, e.x, e.z, 0xffd27a, 5, .5); a3dFx(J, 'vfx/hades-impacto', '#ffd27a', new THREE.Vector3(e.x, e.y + e.b.alt * .6, e.z), e.b.alt * 1.1, .4);
  if (typeof som === 'function') som('metal');
}
function a3dPosturaTempo(J, e, dt){
  if (e.quebra > 0) e.quebra = Math.max(0, e.quebra - dt);
  if (e.postT > 0) e.postT -= dt; else if (e.post > 0) e.post = Math.max(0, e.post - 9 * dt);
}

/* ---------- escudo do hoplita ---------- */
function a3dBloqueia(J, e, o){
  return !!e.b.escudo && !o.forte && !((o.de || J.h).contra > 0) && e.estado === 'andar' && e.stun <= 0 && e.vivo;
}

/* ---------- dicas de primeira vez (uma vez por save; não param a luta) ---------- */
const A3D_DICAS = {
  esquiva:'Esquive no último instante antes do golpe: câmera lenta e o próximo ataque sai crítico',
  hoplita:'Hoplita: o escudo segura os golpes comuns. Feche o combo (3º golpe) ou use as Correntes',
  sacerdote:'Sacerdote: o orbe persegue você. Corte-o com a espada ou esquive para o lado',
  gorgona:'Górgona: o olhar verde petrifica e deixa você lento. Saia do leque',
  ciclope:'Ciclope: saia da marca antes que a clava desça',
  harpia:'Harpia: sobe antes de mergulhar em linha reta',
  lepus:'Rei Lépus: salta e esmaga onde cai — saia do círculo. Ferido, chama as Lebres de Órion',
  postura:'Acertos seguidos enchem a barra dourada do guardião: cheia, ele cambaleia e sofre mais dano',
  elite:'Elite (aura dourada): mais forte e só para com o 3º golpe ou as habilidades. Vale dracmas extras',
  saida:'Ataque durante a esquiva para sair dela com o golpe forte',
  brasas:'Chuva de brasas: cada marca cai na sua vez. Continue se movendo',
  cadeia:'Sequência: acertos seguidos sem levar dano aumentam o dano (10, 25 e 50 golpes)',
};
/* v1.44 (crítica 1.43: "no Minotauro aparece a dica do hoplita"): dica de inimigo só sai com ele em campo; se ele já se foi, a dica
   volta para a próxima vez. E, na luta, uma coisa por vez: a dica espera o aviso central e o "Saia da área". */
const A3D_DICAS_INIMIGO = ['hoplita', 'sacerdote', 'gorgona', 'ciclope', 'harpia', 'lepus'];
function a3dDica(J, k){
  const E = J.treino ? J : a3dEstado(); E.dicas = E.dicas || {};
  if (E.dicas[k] || !A3D_DICAS[k] || (J.filaDicas || []).includes(A3D_DICAS[k])) return;
  E.dicas[k] = 1; (J.filaDicas = J.filaDicas || []).push(A3D_DICAS[k]);
}
function a3dDicas(J, dt){
  if (performance.now() < (J.dicaAte || 0)) return;   /* relógio real: a faixa é uma animação CSS */
  if (!(J.filaDicas || []).length) return;
  if (performance.now() < (J.dicaChk || 0)) return; J.dicaChk = performance.now() + 250;   /* getAnimations recalcula estilos: basta olhar 4× por segundo */
  /* espera o aviso central (arena fechou, nome do chefe) terminar, para não sobrepor */
  const av = $('a3Aviso'); if (av && av.getAnimations().some(a => a.playState === 'running')) return;
  if (J.avisoArea) return;
  const k = Object.keys(A3D_DICAS).find(x => A3D_DICAS[x] === J.filaDicas[0]);
  if (k && A3D_DICAS_INIMIGO.includes(k) && !J.inimigos.some(e => e.vivo && e.tipo === k)){ J.filaDicas.shift(); const E = J.treino ? J : a3dEstado(); if (E.dicas) delete E.dicas[k]; return; }
  const d = J.filaDicas.shift(), el = $('a3Dica'); if (!el) return;
  el.textContent = d; el.getAnimations().forEach(a => a.cancel());
  const lado = getComputedStyle(el).textAlign === 'left' ? '0' : '-50%';   /* v1.50: deitado ela encosta à esquerda; o -50% a cortava */
  el.animate([{opacity:0, transform:`translate(${lado},8px)`}, {opacity:1, transform:`translate(${lado},0)`, offset:.08}, {opacity:1, transform:`translate(${lado},0)`, offset:.88}, {opacity:0, transform:`translate(${lado},0)`}], {duration:4600, fill:'forwards'});
  J.dicaAte = performance.now() + 4800;
}

/* ---------- v0.14: perigos soltos no chão (marcas que caem cada uma na sua vez, independentes de quem lançou) ---------- */
const A3D_BRASA_QUEDA = .8;   /* v1.05 PROVISÓRIO: a brasa aparece no alto 0,8 s antes (antes 0,45 s; pesquisa Grim Dawn) */
const A3D_CICATRIZ = {dur:6, max:12};   /* v1.05 PROVISÓRIO: marca escura que fica no chão depois do impacto */
function a3dCicatriz(J, x, z, r){
  J.cicatrizes = (J.cicatrizes || []).filter(c => c.t < c.dur);
  while (J.cicatrizes.length >= A3D_CICATRIZ.max){ const v = J.cicatrizes.shift(); v.t = v.dur; }
  a3dDecal(J, x, z, r * .9, 0x1c0e08, A3D_CICATRIZ.dur, {enche:false});
  J.cicatrizes.push(J.efeitos[J.efeitos.length - 1]);
}
// Núcleo opaco e borda escura para manter a leitura contra o mármore e cortes aditivos.
function a3dVenenoMapa(J){   /* v1.50: gota viva — miolo claro, casca verde e um respingo; o brilho vem da cor acima de 1 */
  if(J.texVeneno)return J.texVeneno;
  const c=document.createElement('canvas');c.width=c.height=64;
  const x=c.getContext('2d'),g=x.createRadialGradient(29,27,1,32,32,30);
  g.addColorStop(0,'rgba(236,255,190,1)');g.addColorStop(.22,'rgba(176,246,84,1)');g.addColorStop(.5,'rgba(84,186,32,.92)');g.addColorStop(.74,'rgba(34,104,16,.5)');g.addColorStop(1,'rgba(20,70,8,0)');
  x.fillStyle=g;x.fillRect(0,0,64,64);
  J.texVeneno=new THREE.CanvasTexture(c);J.texVeneno.encoding=THREE.sRGBEncoding;
  return J.texVeneno;
}
function a3dPerigo(J, fonte, x, z, r, prep, o = {}){
  const p = {elemento:o.elemento, fonte, x, z, r, prep, t:0, mult:o.mult || 1, forte:!!o.forte, cor:o.cor || '#ff7a2a'};
  p.decal = a3dDecal(J, x, z, r, o.corDecal || 0xd8381a, prep, {});
  /* borda clara: sobre o mármore claro só o preenchimento quase some */
  const bd = new THREE.Mesh(new THREE.RingGeometry(r * .86, r, 40), new THREE.MeshBasicMaterial({color:o.elemento|| (o.veneno?0xd0ff63:0xffb45a), transparent:true, opacity:0, depthWrite:false, side:THREE.DoubleSide}));
  bd.rotation.x = -Math.PI / 2; bd.position.set(x, a3dChao(J, z) + .05, z); J.cena.add(bd); J.efeitos.push({o:bd, t:0, dur:prep, decal:true, enche:true}); p.borda = bd;
  if (!J.texPoeira) a3dPoeira(J, 0, 0, 0, 0);
  /* brasa que despenca do alto nos últimos instantes, vinda do lado de quem a lançou */
  const m = new THREE.Sprite(new THREE.SpriteMaterial({map:o.veneno?a3dVenenoMapa(J):J.texPoeira, color:o.elemento|| (o.veneno?0xffffff:0xff8a3a), transparent:true, opacity:0, depthWrite:false, blending:o.veneno?THREE.NormalBlending:THREE.AdditiveBlending}));
  m.scale.set(2, 2, 1); m.visible = false; J.cena.add(m); p.m = m;
  const dx = fonte ? fonte.x - x : 0, dz = fonte ? fonte.z - z : 1, d = Math.hypot(dx, dz) || 1; p.de = {dx:dx / d * 3.5, dz:dz / d * 3.5};
  if(o.veneno){
    p.boca=o.veneno;
    p.origem=new THREE.Vector3();
    m.renderOrder=3;
    m.scale.set(.8,.95,1); m.material.color.setRGB(1.05,1.35,.9);
  }
  J.perigos.push(p); return p;
}
function a3dPerigos(J, dt){
  for (let i = J.perigos.length - 1; i >= 0; i--){
    const p = J.perigos[i]; p.t += dt;
    if (p.fonte && !p.fonte.vivo){ a3dPerigoSome(J, p); J.perigos.splice(i, 1); continue; }   /* quem lançou caiu: as brasas se apagam */
    const falta = p.prep - p.t, y0 = a3dChao(J, p.z);
    if(p.boca){
      // O disparo acompanha a mandíbula até a saída, depois segue uma parábola.
      if(!p.lancado){
        p.boca.updateWorldMatrix(true,false);
        p.boca.localToWorld(p.origem.set(0,.04,1));
        p.lancado=falta<=.88;
      }
      const k=Math.max(0,Math.min(1,1-falta/.88));
      p.m.visible=true;
      p.m.material.opacity=p.lancado?.96:.48;
      p.m.position.set(p.origem.x+(p.x-p.origem.x)*k,
        p.origem.y+(y0+.1-p.origem.y)*k+7*k*(1-k),p.origem.z+(p.z-p.origem.z)*k);
      { const v=.12*Math.sin(p.t*23+p.x); p.m.scale.set(.8-v,.95+v,1); }
      if(p.lancado&&!J.leve&&(p.pinga=(p.pinga||0)-dt)<=0&&k<.95){ p.pinga=.045; a3Sopro(J,p.m.position.x,p.m.position.y,p.m.position.z,p.t*9,.25,.5,{tam:.5,op:.7,sobe:-.8,dur:.45,cor:0x8fe03c}); }
    }else if (falta < A3D_BRASA_QUEDA && falta > 0){ const k = 1 - falta / A3D_BRASA_QUEDA; p.m.visible = true; p.m.material.opacity = .95;
      p.m.position.set(p.x + p.de.dx * (1 - k), y0 + .4 + 10 * (1 - k) * (1 - k), p.z + p.de.dz * (1 - k)); }
    if (falta > 0) continue;
    J.cena.remove(p.m); p.m.material.dispose();
    if (p.decal) p.decal.material.opacity = 0; if (p.borda) p.borda.visible = false;
    a3dFx(J, 'vfx/neutro-explosao', p.cor, new THREE.Vector3(p.x, y0 + .5, p.z), p.r * 1.9, .4);
    a3dOnda(J, p.x, p.z, p.elemento|| (p.boca?0x83ee45:0xff7a3a), p.r * 1.3, .35); a3dPoeira(J, p.x, p.z, 4, .5, {cor:0x5a3a2a});
    if(!p.boca&&!p.elemento)a3dCicatriz(J, p.x, p.z, p.r);
    if (typeof som === 'function') som('explosao', {intervalo:110});
    if (!J.acabou) for (const A of (typeof a3dHerois === 'function' ? a3dHerois(J) : [J.h])) if ((A !== J.h || !p.esquivado) && Math.hypot(A.x - p.x, A.z - p.z) < p.r) a3dSofrer(J, p.mult, p.fonte, {forte:p.forte}, A);
    J.perigos.splice(i, 1);
  }
}
function a3dPerigoSome(J, p){ J.cena.remove(p.m); p.m.material.dispose(); if (p.decal) p.decal.visible = false; if (p.borda) p.borda.visible = false; }
function a3dLimparPerigos(J){ (J.perigos || []).forEach(p => a3dPerigoSome(J, p)); J.perigos = []; }
// As marcas são fixadas no começo da ação. O alvo pode sair de todas.
function a3ChuvaDominio(J,e,g,H,n){
  const id=g.padrao,cor=id==='equidna'?0x9ddd4d:e.b.cor;
  const alvos=a3dHerois(J);
  for(let i=0;i<n;i++){
    const lado=i%2?1:-1,passo=Math.ceil(i/2);
    let x=H.x,z=H.z;
    switch(id){
      case 'kraken': x+=lado*passo*2.7;break; // onda transversal
      case 'encelado': z+=lado*passo*2.65;break; // fissura longitudinal
      case 'tifao': x+=lado*passo*2.2;z-=passo*1.85;break;
      case 'equidna':{
        const a=i*Math.PI*2/n;
        x+=3.4*Math.cos(a);z+=3.4*Math.sin(a);break;
      }
      case 'hecatonquiro':{
        const alvo=alvos[i%alvos.length]||H;
        x=alvo.x;z=alvo.z;break;
      }
    }
    const alvo={x,z};
    a3SolLimitar(J.solar,alvo);
    a3dPerigo(J,e,alvo.x,alvo.z,1.36,1.1+i*.19,
      {mult:g.mult,cor:'#'+cor.toString(16).padStart(6,'0'),elemento:cor,corDecal:cor});
  }
}
/* Quimera: cospe brasas para o alto; a 1ª cai onde o Hades está, as outras em volta, uma depois da outra */
function a3dChuvaBrasas(J, e, g){
  const H = e.alvo && !e.alvo.caido ? e.alvo : J.h, n = g.n || 5;
  if(g.padrao&&J.solar)return a3ChuvaDominio(J,e,g,H,n);
  const bocas=g.veneno&&e.m3?.cabecas;
  if(!bocas){
    a3dFx(J, 'vfx/neutro-explosao', '#ff7a2a', new THREE.Vector3(e.x, e.y + e.b.alt * .8, e.z), 2.4, .4);
    if (typeof som === 'function') som('fogo', {intervalo:150});
    a3dDica(J, 'brasas');
  }
  for (let i = 0; i < n; i++){
    const a = Math.random() * Math.PI * 2, d = i === 0 ? 0 : 1.6 + Math.random() * 3;
    const s = J.arenaFechada, x = Math.max(s ? -s.meia + 1 : -6, Math.min(s ? s.meia - 1 : 6, H.x + Math.cos(a) * d));
    const z = Math.max(s ? s.z0 + 1 : -1e9, Math.min(s ? s.z1 - 1 : 1e9, H.z + Math.sin(a) * d));
    const nova=bocas&&e.m3.cuspir, cab=bocas&&(nova?e.m3.cuspir(i,.07+i*.2):bocas[[3,1,5,0,6,2,4][i%7]]);   /* v1.50: só cabeça viva cospe, em sequência */
    if(cab&&!nova)cab.disparo=.07+i*.2;
    a3dPerigo(J,e,x,z,1.5,.95+i*.2,cab?
      {mult:g.mult,veneno:cab.cadeia[6],cor:'#8eea32',corDecal:0x58ac21}:{mult:g.mult});
  }
}

/* ---------- v0.14: sequência de golpes — cada acerto conta; levar dano ou ficar 2,2 s sem acertar zera.
   10, 25 e 50 golpes dão +5%, +10% e +15% de dano (provisório) ---------- */
const A3D_CADEIA = {janela:2.2, faixas:[10, 25, 50], bonus:[0, .05, .10, .15]};
function a3dCadeiaNivel(n){ const f = A3D_CADEIA.faixas; return n >= f[2] ? 3 : n >= f[1] ? 2 : n >= f[0] ? 1 : 0; }
function a3dCadeiaMult(J){ return 1 + A3D_CADEIA.bonus[a3dCadeiaNivel(J.cadeia || 0)]; }
function a3dCadeia(J){
  J.cadeia = (J.cadeia || 0) + 1; J.cadeiaT = A3D_CADEIA.janela; J.maiorCadeia = Math.max(J.maiorCadeia || 0, J.cadeia);
  const el = document.getElementById('a3Cad'); if (!el || J.cadeia < 3) return;
  const nv = a3dCadeiaNivel(J.cadeia);
  if (!el.classList.contains('on') || nv !== (J.cadeiaNv || 0)){
    J.cadeiaNv = nv; el.className = 'a3-cadeia on t' + nv;
    document.getElementById('a3CadL').textContent = nv ? 'golpes · +' + Math.round(A3D_CADEIA.bonus[nv] * 100) + '%' : 'golpes';
    if (nv){ a3dDica(J, 'cadeia'); if (typeof som === 'function') som('luz', {intervalo:200}); }
  }
  const n = document.getElementById('a3CadN'); n.textContent = J.cadeia;
  if (!J.sutil && n.animate) n.animate([{transform:'scale(1.28)'}, {transform:'scale(1)'}], {duration:170, easing:'ease-out'});
}
function a3dCadeiaFim(J){
  if (!J.cadeia) return;
  J.cadeia = 0; J.cadeiaT = 0; J.cadeiaNv = 0;
  const el = document.getElementById('a3Cad'); if (el && el.classList.contains('on')) el.className = 'a3-cadeia some';
}

/* ---------- v0.14: o corpo caído se desfaz em cinzas escuras e algumas faíscas (almas) que sobem; v1.26: ouro pálido no lugar do verde-água ---------- */
function a3dCinzas(J, e, corBrasa = 0xf0c890){
  if (!J.texPoeira) a3dPoeira(J, 0, 0, 0, 0);
  const A = e.b.alt, gr = e.chefe || e.sub ? 2.2 : 1, n = Math.round(9 * gr), m = Math.round(11 * gr); if (e.m3?.D) corBrasa = J.dominioTema && !e.chefe && !e.sub ? J.dominioTema.brilho : e.m3.D.brasa;
  /* v1.58: cinza e fagulha saem do lote de partículas (nenhuma chamada nova por morte), do lugar onde o corpo ficou */
  { const G = typeof g3 === 'function' && g3(J); if (G){ const K = e.m3 && e.m3.cai && e.m3.cai.cheio && e.m3.cai.K.cinza || corBrasa, id = g3Cor(G, K), f0 = g3Cor(G, 0x3a3040), P = e.m3 && e.m3.trapo ? e.m3.trapo.P : null, q = Math.max(.6, G.k || 1);
    for (let i = 0; i < Math.round((n + m + 6) * q); i++){ const p = P ? P[Math.random() * P.length | 0] : null, x = p ? p.x : e.x + (Math.random() - .5) * A * .8, z = p ? p.z : e.z + (Math.random() - .5) * .6, y = p ? p.y : e.y + .1 + Math.random() * A * .35, br = i % 3 > 0; g3P(G, br ? 'brasa' : 'fumaca', br ? id : f0, x + (Math.random() - .5) * .25, y, z + (Math.random() - .5) * .25, {v:[(Math.random() - .5) * .7, (br ? 1 : .6) + Math.random() * .8, (Math.random() - .5) * .7], tam:br ? .11 + Math.random() * .08 : .5 + Math.random() * .4, dur:(br ? 1 : .9) + Math.random() * .5, grav:-.7, freio:1, atraso:Math.random() * .45, ang:Math.random() * 6, giro:2}); } return; } }
  for (let i = 0; i < n + m; i++){
    const brasa = i >= n, tam = (brasa ? .09 + Math.random() * .1 : .5 + Math.random() * .4) * Math.sqrt(gr);   /* v1.50: fagulha miúda e viva, sem bola clara */
    const chave = brasa ? 'cinzaBrasa' : 'cinzaFumo';   /* v1.32: cinzas voltam para a reserva (uma por mistura) */
    let sp = typeof a3dDoPool === 'function' && a3dDoPool(J, chave);
    if (sp) sp.material.color.set(brasa ? corBrasa : 0x241a2c);
    else sp = new THREE.Sprite(new THREE.SpriteMaterial({map:J.texPoeira, color:brasa ? corBrasa : 0x241a2c, transparent:true, opacity:.9, depthWrite:false,
      blending:brasa ? THREE.AdditiveBlending : THREE.NormalBlending}));
    if (brasa) sp.material.color.multiplyScalar(2.2);
    sp.userData.pool = chave;
    sp.position.set(e.x + (Math.random() - .5) * A * .9, e.y + .1 + Math.random() * A * .35, e.z + (Math.random() - .5) * .6);
    sp.scale.set(tam, tam, 1); J.cena.add(sp);
    J.efeitos.push({o:sp, t:0, dur:(brasa ? 1.1 : .9) + Math.random() * .5, cresce:brasa ? .4 : .7, base:tam, prop:1, gira:0,
      vel:new THREE.Vector3((Math.random() - .5) * .8, 0, (Math.random() - .5) * .5), amort:.5, flutua:(brasa ? 1.6 : .9) + Math.random() * .7});
  }
}

// Alterna orbe e ritual. Uma invocação por elite e no máximo duas vivas.
// Não consumir o ritual enquanto a preparação ainda pode ser interrompida.
function a3Ritual(J,e){
  /* v1.22: ferido (75% da vida), o Rei Lépus bate as patas e chama duas Lebres de Órion, uma vez por luta */
  if(e.tipo==='lepus'){
    if(e.invocou||e.hp/e.max>.75||!a3CabeInvocacao(J))return null;
    return {x:e.x,z:e.z,tipo:'invocar',prep:1.2,corDecal:0xe0a040,rotulo:'Chamado do bando'};
  }
  if(e.tipo!=='sacerdote'||e.chefe||!e.orbePronto)return null;
  if(e.elite&&!e.invocou&&J.nivel>=3&&a3CabeInvocacao(J)){
    const alvo={x:e.x+(e.x>0?-1.6:1.6),z:e.z};
    a3LimitarVia(a3dSeg(J,e.z),alvo,.6);
    return {...alvo,tipo:'invocar',prep:1.55,corDecal:0xc597ff};
  }
  let alvo=null,vida=.68;
  for(const a of J.inimigos){
    if(a===e||!a.vivo||a.entra>0||a.chefe||a.sub||a.tipo==='sacerdote')continue;
    if(a.hp/a.max<vida&&Math.hypot(a.x-e.x,a.z-e.z)<7){
      alvo=a;vida=a.hp/a.max;
    }
  }
  return alvo?{tipo:'curar',alvo,x:alvo.x,z:alvo.z,prep:1.18,corDecal:0x53e3b9}:null;
}
function a3CabeInvocacao(J){
  let vivos=0,crias=0;
  for(const a of J.inimigos)if(a.vivo){
    vivos++;if(a.invocado)crias++;
  }
  return vivos<10&&crias<2;
}
function a3ConcluirRitual(J,e,g){
  e.orbePronto=false;
  g.carga.visible=g.mira.visible=false;
  if(g.tipo==='invocar'){
    if(e.invocou||!a3CabeInvocacao(J))return;
    e.invocou=true;
    if(e.tipo==='lepus'){   /* duas lebres saltam dos lados do rei */
      for(const lado of [-1,1]){
        const p={x:e.x+lado*2.2,z:e.z+.6};a3LimitarVia(a3dSeg(J,e.z),p,.6);
        const a=a3dCriarInimigo(J,'lebre',p.x,p.z);a.invocado=true;a.cd=.9;a3dOnda(J,a.x,a.z,g.corDecal,1.5,.42);
      }
      a3dOnda(J,e.x,e.z,g.corDecal,4,.5);return;
    }
    const a=a3dCriarInimigo(J,'esqueleto',g.x,g.z);
    a.invocado=true;a.cd=1.15;
    a3dOnda(J,a.x,a.z,g.corDecal,1.8,.48);
  }else{
    const a=g.alvo;
    if(!a.vivo||Math.hypot(a.x-e.x,a.z-e.z)>8)return;
    const ganho=Math.min(a.max-a.hp,Math.round(a.max*.16));
    if(ganho<=0)return;
    a.hp+=ganho;
    a3dOnda(J,a.x,a.z,g.corDecal,1.7,.46);
    a3dNum(J,new THREE.Vector3(a.x,a.y+a.b.alt,a.z),'+'+ganho,'cura');
  }
}
