/* =========================================================
   CRONOS, O DEVORADOR DAS ERAS (v1.01) — pedido do proprietário: "refaça tbm o khronos, ta praticamente so copiando o
   hiperion so que com outras cores". Mesmo esqueleto e mesma animação das mãos (hiperion.js), mas silhueta, arma,
   núcleo, cenário e golpes próprios: capuz e manto, a harpe (foice) na mão direita, a ampulheta no peito, o Relógio das
   Eras atrás dele no lugar do sol, e os golpes Ceifa, Cravar a foice e Areia do tempo. Desenho original do KLEOS.
   Medidas em metros locais do colosso (olhando para -Z); valores de forma e de ritmo são de ajuste (PROVISÓRIOS).
   ========================================================= */
const A3_CRONOS = {
  pano:0x140d09, panoBorda:0x5a4426, bronze:0xb88a46, gume:0xffe2a0, areia:0xe9c27a, pedra:0x5a5148,
  areiaZona:{r:2.6, dur:5, lento:.6, n:3},   /* Areia do tempo: zonas que deixam lento (PROVISÓRIO) */
};
function a3EhCronosJ(J){ return !!(J && J.colosso && J.colosso.id === "cronos"); }

/* ---------- visual: capuz, manto, harpe, ampulheta e Relógio das Eras ---------- */
function a3CronosVisual(J, S, T){
  const C = A3_CRONOS, pano = new T.MeshLambertMaterial({color:C.pano, emissive:0x070403, side:T.DoubleSide});
  const borda = new T.MeshStandardMaterial({color:C.panoBorda, roughness:.5, metalness:.6});
  const bronze = new T.MeshStandardMaterial({color:C.bronze, roughness:.38, metalness:.85, emissive:0x2a1a06});
  const gume = new T.MeshBasicMaterial({color:C.gume, transparent:true, opacity:.85, blending:T.AdditiveBlending, depthWrite:false});
  /* capuz: casca aberta na frente, caindo sobre a nuca */
  const capuz = new T.Mesh(new T.SphereGeometry(2.75, 36, 18, Math.PI * 1.5 + .82, Math.PI * 2 - 1.64, 0, 2.15), pano);
  capuz.position.set(0, .7, .55); capuz.scale.set(.95, 1.05, 1.05); S.cabeca.add(capuz);
  const aro = new T.Mesh(new T.TorusGeometry(2.62, .12, 8, 48, Math.PI * 2 - 1.64), borda);
  aro.rotation.set(Math.PI / 2 - .55, 0, -Math.PI / 2 + .82); aro.position.set(0, .2, -.2); S.cabeca.add(aro);
  /* manto: cai das costas e dos ombros (só a metade de trás, aberto na frente) */
  const manto = new T.Mesh(new T.CylinderGeometry(4.6, 7.2, 8, 40, 1, true, -Math.PI * .5 - .45, Math.PI + .9), pano);
  manto.position.set(0, -2.6, 1.6); S.torso.add(manto);
  const gola = new T.Mesh(new T.TorusGeometry(5.5, .28, 8, 48, Math.PI + 2.1), borda);
  gola.rotation.set(Math.PI / 2, 0, Math.PI * .5 - 1.05); gola.position.set(0, 1.3, 1.2);   /* a gola ficava como uma barra na frente do rosto: fora */
  /* harpe: cabo longo de bronze e lâmina em crescente, na mão direita */
  const harpe = S.harpe = new T.Group();
  const cabo = new T.Mesh(new T.CylinderGeometry(.22, .26, 15, 10), bronze); cabo.position.y = 3.5; harpe.add(cabo);
  for (const y of [-3.6, 2, 10.6]){ const anel = new T.Mesh(new T.TorusGeometry(.32, .1, 6, 16), bronze); anel.rotation.x = Math.PI / 2; anel.position.y = y; harpe.add(anel); }
  const lamina = new T.Mesh(new T.TorusGeometry(4.2, .55, 4, 40, 2.25), bronze); lamina.scale.set(1, 1, .28);
  lamina.position.set(-4.2, 10.9, 0); lamina.rotation.z = -.15; harpe.add(lamina);
  const fio = new T.Mesh(new T.TorusGeometry(4.75, .09, 4, 40, 2.2), gume); fio.position.copy(lamina.position); fio.rotation.z = -.13; harpe.add(fio);
  S.gumeHarpe = gume;
  harpe.position.set(0, -.2, -.5); harpe.scale.setScalar(.58); S.bracos[1].mao.add(harpe);
  /* ampulheta no peito no lugar do coração de sol */
  const amp = S.ampulheta = new T.Group(), vidro = new T.MeshBasicMaterial({color:C.areia, transparent:true, opacity:.75, blending:T.AdditiveBlending, depthWrite:false});
  const cone = (inv) => { const m = new T.Mesh(new T.ConeGeometry(.75, 1.1, 16, 1, true), vidro); m.rotation.x = inv ? Math.PI : 0; m.position.y = inv ? .55 : -.55; amp.add(m); };
  cone(false); cone(true);
  for (const y of [-1.15, 1.15]){ const t = new T.Mesh(new T.CylinderGeometry(.95, .95, .14, 16), bronze); t.position.y = y; amp.add(t); }
  for (let i = 0; i < 3; i++){ const a = i / 3 * Math.PI * 2, h = new T.Mesh(new T.CylinderGeometry(.06, .06, 2.3, 6), bronze); h.position.set(Math.cos(a) * .9, 0, Math.sin(a) * .9); amp.add(h); }
  amp.position.copy(S.coracao.position).add(new T.Vector3(.27, .2, -.35)); amp.scale.setScalar(1.25); S.torso.add(amp);
  if (S.corpoIA){ capuz.visible = aro.visible = manto.visible = amp.visible = false; }   /* moldes r6: o corpo de IA já traz a armadura e o manto pintados; a harpe e o relógio ficam */
  S.coracao.material = S.coracao.material.clone(); S.coracao.material.color.setHex(C.areia);
  /* Relógio das Eras: aro de pedra com 12 marcas e dois ponteiros, onde o Hipérion tem o sol */
  const rel = S.relogio = new T.Group(), pedra = new T.MeshStandardMaterial({color:C.pedra, roughness:.85, metalness:.1, emissive:0x120c06});
  const anel = new T.Mesh(new T.TorusGeometry(10.5, .55, 8, 96), pedra); rel.add(anel);
  const anel2 = new T.Mesh(new T.TorusGeometry(8.9, .22, 6, 96), bronze); rel.add(anel2);
  for (let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2, m = new T.Mesh(new T.BoxGeometry(i % 3 ? .35 : .6, i % 3 ? 1.3 : 2.1, .4), i % 3 ? pedra : bronze);
    m.position.set(Math.sin(a) * 9.7, Math.cos(a) * 9.7, 0); m.rotation.z = -a; rel.add(m); }
  const ponteiro = (comp, larg) => { const g = new T.Group(), m = new T.Mesh(new T.BoxGeometry(larg, comp, .3), bronze); m.position.y = comp / 2; g.add(m); rel.add(g); return g; };
  S.ponteiroH = ponteiro(5.6, .5); S.ponteiroM = ponteiro(8.2, .3);
  const brilho = new T.Mesh(new T.CircleGeometry(10.2, 64), new T.MeshBasicMaterial({color:0x22180c, transparent:true, opacity:.78, depthWrite:false}));
  brilho.position.z = .3; rel.add(brilho);
  rel.position.set(0, 6.9, 15.6); S.raiz.add(rel);
  /* zonas de areia no chão (Areia do tempo) */
  J.areias = [];   /* zonas de areia no chão (Areia do tempo) */
}
/* por quadro: os ponteiros andam (mais rápido na fúria) e a areia da ampulheta escorre */
function a3CronosAnimar(J, S, e){
  if (!S.relogio) return;
  const t = J.tempo, furia = e && e.hp <= e.max * .5 ? 1 : 0, vel = 1 + 2.5 * furia;
  S.ponteiroM.rotation.z = -t * .35 * vel; S.ponteiroH.rotation.z = -t * .03 * vel;
  if (S.ampulheta) S.ampulheta.rotation.y = t * .4;
  a3CronosHarpe(S, e);
  if (S.gumeHarpe) S.gumeHarpe.opacity = .55 + .3 * Math.sin(t * 3) + (e && e.estado === 'prep' ? .3 : 0);
}

/* ---------- golpes próprios (ciclo de 4; tempos PROVISÓRIOS) ----------
   Ceifa: a harpe (mão direita) varre a plataforma de um lado ao outro, rente ao chão.
   Cravar a foice: a lâmina desce onde o herói está e fica presa (abre a janela do ponto fraco na mão da foice).
   Areia do tempo: a mão esquerda espalha areia; onde ela cai o chão deixa lento por alguns segundos.
   Punho das Eras: soco da mão esquerda que crava (segunda janela). */
function a3CronosAtaque(J, e, H, i, base){
  const S = J.solar, c = S ? S.centro : e.z, fase = e.fase || 1, ciclo = i % 4, b = e.b;
  if (ciclo === 0){ const lado = Math.random() < .5 ? -1 : 1, zb = Math.max(c - 8.5, Math.min((S ? S.z : c) - .6, H.z));
    return {...base, tipo:'linha', x:lado * 11, z:zb, fx:-lado, fz:0, comp:22, larg:1.6 + .15 * fase, mult:1.3, dash:.001, prep:b.prep * 1.15, varre:lado, mao:1, ceifa:true, corDecal:0x4a0608}; }
  if (ciclo === 1) return {...base, tipo:'circulo', x:H.x, z:H.z, r:2.6 + fase * .3, mult:1.45, prep:b.prep * 1.05, mao:1, crava:true, foice:true, corDecal:0x4a0608};
  if (ciclo === 2) return {...base, tipo:'chuva', n:3 + fase, mult:.8, forte:false, areia:true, corDecal:0x4a0608};
  return {...base, tipo:'circulo', x:H.x, z:H.z, r:3 + fase * .3, mult:1.3, prep:b.prep * 1.1, mao:0, crava:true, corDecal:0x4a0608};
}
function a3CronosAreia(J, x, z){
  const A = A3_CRONOS.areiaZona, T = THREE;
  const m = new T.Mesh(new T.CircleGeometry(A.r, 32), new T.MeshBasicMaterial({color:A3_CRONOS.areia, transparent:true, opacity:.45, depthWrite:false}));
  m.rotation.x = -Math.PI / 2; m.position.set(x, (J.solar ? J.solar.piso : 0) + .05, z); J.cena.add(m);
  (J.areias = J.areias || []).push({x, z, t:A.dur, m});
}
/* por passo da luta: a areia nasce quando o golpe sai; heróis dentro dela ficam lentos (H.areia) */
function a3CronosPasso(J, e, dt){
  const g = e.golpe;
  if (g && g.areia && e.estado === 'atq' && !g.areiaFeita){ g.areiaFeita = true;
    const hs = a3dHerois(J).filter(a => a.vivo !== false);
    for (let k = 0; k < A3_CRONOS.areiaZona.n && hs.length; k++){ const a = hs[k % hs.length]; a3CronosAreia(J, a.x + (Math.random() - .5) * 2.5, a.z + (Math.random() - .5) * 2.5); } }
  if (!J.areias || !J.areias.length) return;
  const A = A3_CRONOS.areiaZona;
  for (let i = J.areias.length - 1; i >= 0; i--){ const z = J.areias[i]; z.t -= dt;
    z.m.material.opacity = .45 * Math.min(1, z.t / .8); z.m.rotation.z += dt * .5;
    for (const H of a3dHerois(J)) if (Math.hypot(H.x - z.x, H.z - z.z) < A.r) H.areia = Math.max(H.areia || 0, .25);
    if (z.t <= 0){ J.cena.remove(z.m); z.m.geometry.dispose(); z.m.material.dispose(); J.areias.splice(i, 1); } }
}
/* a harpe segue a mão, mas a orientação é fixada no mundo: de pé com a lâmina no alto; na Ceifa deita para varrer e
   no Cravar a foice tomba para a frente (ângulos em radianos, de apresentação) */
const A3_HARPE_POSE = {pe:[-.15, 0, .2], ceifa:[-1.35, 0, 1.2], crava:[-1.7, 0, .15]};
function a3CronosHarpe(S, e){
  if (!S.harpe || !S.harpe.parent) return;
  const T = THREE, g = e && e.golpe, P = A3_HARPE_POSE;
  const k = !g ? 0 : e.estado === 'prep' ? Math.min(1, e.t / g.prep) : e.estado === 'atq' ? 1 : 0;
  const alvo = g && g.ceifa ? P.ceifa : g && g.foice ? P.crava : P.pe, m = THREE.MathUtils.smoothstep(k, .35, 1);
  S.harpeQ = S.harpeQ || {q:new T.Quaternion(), p:new T.Quaternion(), e:new T.Euler()};
  const H = S.harpeQ;
  H.e.set(P.pe[0] + (alvo[0] - P.pe[0]) * m, P.pe[1] + (alvo[1] - P.pe[1]) * m, P.pe[2] + (alvo[2] - P.pe[2]) * m);
  S.harpe.parent.updateWorldMatrix(true, false); S.harpe.parent.getWorldQuaternion(H.p);
  S.harpe.quaternion.copy(H.p.invert().multiply(H.q.setFromEuler(H.e)));
}
