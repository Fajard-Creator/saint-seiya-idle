/* =========================================================
   ASCENSÃO 3D · FINALIZAÇÃO (v1.50) — o golpe que encerra elite, subchefe e guardião.
   · Só do líder, no máximo uma a cada 25 s, só com o alvo quebrado e quase sem vida, e nunca com o jogador em perigo.
   · Um roteiro por porte: pequena (corta e atravessa), humanoide (perna, joelho, cabeça), quadrúpede (flanco e pescoço),
     gigante (derruba o apoio, sobe e desce na cabeça), voadora (salta, agarra o ar e crava no chão).
   · Câmera baixa ao lado, parada no contato, retorno sem corte. Toque ou tecla encerra na hora.
   · Desligada com efeitos reduzidos ou com "pular animação do especial": o golpe comum termina a luta.
   O corpo do herói usa os golpes que ele já tem (kit e coreografia): aqui só há tempo, lugar e altura.
   ========================================================= */
const A3_FIN = {folga:25, vida:{elite:.22, sub:.12, chefe:.08}, minVida:.35, perto:3.4, volta:.42};
/* batida: [s, golpe do combo, região, 'quebra'|'mata']; passos do herói [s, frente (m além do corpo), lado, altura (fração do alvo)] */
const A3_FIN_ROTEIRO = {
  pequena:{dur:1.05, bate:[[.44, 1, 'tronco', 'mata']], via:[[0, 1.5, 0, 0], [.30, 1.7, 0, 0], [.50, -1.7, .35, 0], [1.05, -2.0, .35, 0]], gira:[[.62, 0], [1.05, .55]], cam:{lado:1, frente:.2, alt:.42, d:1}},
  humanoide:{dur:1.25, bate:[[.36, 1, 'perna', 'quebra'], [.84, 2, 'cabeca', 'mata']], via:[[0, 1.0, 0, 0], [.34, .55, 0, 0], [.55, .95, 0, 0], [.84, .55, 0, 0], [1.25, .7, 0, 0]], cam:{lado:1, frente:.1, alt:.36, d:1}},
  quadrupede:{dur:1.25, bate:[[.40, 0, 'perna', 'quebra'], [.86, 2, 'cabeca', 'mata']], via:[[0, 1.0, 0, 0], [.36, .35, .9, 0], [.60, .8, 1.25, 0], [.72, .7, 1.1, .3], [.86, .35, .9, .06], [1.25, .6, 1.1, 0]], cam:{lado:1, frente:.35, alt:.40, d:1.05}},
  gigante:{dur:1.4, bate:[[.36, 1, 'perna', 'quebra'], [.96, 2, 'cabeca', 'mata']], via:[[0, .8, 0, 0], [.34, .15, 0, 0], [.56, .7, 0, 0], [.80, .15, 0, .34], [.94, -.05, 0, .24], [1.16, .75, 0, .04], [1.4, .9, 0, 0]], cam:{lado:1, frente:.45, alt:.20, d:1.05}},
  voadora:{dur:1.1, bate:[[.52, 2, 'tronco', 'mata']], via:[[0, 1.3, 0, 0], [.26, 1.0, 0, 0], [.46, .35, 0, 1.0], [.54, .3, 0, .85], [.72, .45, 0, .05], [1.1, .8, 0, 0]], cam:{lado:1, frente:.3, alt:.34, d:1.25}}
};
function a3FinPorte(e){ const M = e.m3, A = e.b.alt; if (e.voa) return 'voadora'; if (A > 3) return 'gigante'; if (M.D.tipo !== 'bipede' && M.D.tipo !== 'serpe') return 'quadrupede'; return A < 2.2 && !(e.b.escudo) && M.idx.arma == null ? 'pequena' : 'humanoide'; }
function a3FinalAlvo(J){
  const H = J.h; if (J.sutil || J.fin || J.acabou || J.intro || J.travessia || J.solar || J.treino || H.caido || J.cine > 0 || typeof especialSemAnimacao === 'function' && especialSemAnimacao() || S.settings && S.settings.fxReduz) return null;
  if (J.tempo - (J.finT ?? -99) < A3_FIN.folga || H.hp < H.max * A3_FIN.minVida || H.petra > 0 || H.preso > 0 || H.estado !== 'livre' && H.estado !== 'golpe') return null;
  let m = null, md = 1e9; for (const e of J.inimigos){ const M = e.m3; if (!e.vivo || e.entra > 0 || e.invul > 0 || e.b.tita || !M || !M.jeito || M.trapo || e.vooCombo) continue; const L = A3_FIN.vida[e.chefe ? 'chefe' : e.sub ? 'sub' : e.elite ? 'elite' : '']; if (!L || e.hp > e.max * L) continue;
    if (!(e.quebra > 0 || M.joelho || e.stun > .12)) continue; const d = Math.hypot(e.x - H.x, e.z - H.z) - a3dRaioCorpo(e, .3); if (d < A3_FIN.perto && d < md){ md = d; m = e; } }
  if (!m) return null;
  for (const e of J.inimigos) if (e !== m && e.vivo && e.estado === 'prep' && a3dNaArea(e, H.x, H.z, .5)) return null;   /* golpe a caminho: primeiro a esquiva */
  for (const p of J.projeteis) if (Math.hypot(p.x - H.x, p.z - H.z) < 2.6) return null; for (const p of J.perigos || []) if (Math.hypot(p.x - H.x, p.z - H.z) < (p.r || 1) + .6) return null;
  return m;
}
/* automático: acontece sozinha; no manual, quando o jogador ataca */
function a3FinalTenta(J){ if (J.tempo < (J.finVe || 0)) return false; J.finVe = J.tempo + (J.auto ? .12 : 0); if (!J.auto && !(J.h.estado === 'golpe' && !J.h.bateu)) return false; const e = a3FinalAlvo(J); return e ? a3FinalComeca(J, e) : false; }
function a3FinalComeca(J, e){
  const H = J.h, M = e.m3, tipo = a3FinPorte(e), R = A3_FIN_ROTEIRO[tipo], dx = H.x - e.x, dz = H.z - e.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, s = a3dSeg(J, e.z), c = J.cam.position;
  let lado = (c.x - e.x) * -uz + (c.z - e.z) * ux > 0 ? 1 : -1; { const lim = a3Largura(s, e.z) - .3, eixo = s.t === 'via' ? a3Rumo(s, e.z) : 0, D = 2.4 + e.b.alt * .9, fora = l => Math.abs(e.x + ux + -uz * l * D - eixo) > lim; if (fora(lado) && !fora(-lado)) lado = -lado; }
  if (e.estado === 'prep') a3dCancelarGolpe(J, e); e.estado = 'andar'; e.golpe = null; e.vx = e.vz = 0; e.stun = 3; e.altSalto = 0; M.camb = null;
  const r = Math.max(.35, a3dRaioCorpo(e, .3)); J.fin = {e, tipo, R, t:0, i:0, ux, uz, sx:-uz * lado, sz:ux * lado, r, de:d - r, x:e.x, z:e.z, parada:0, lado, escondidos:[], cam0:c.clone(), q0:J.cam.quaternion.clone(), fov0:J.cam.fov, rot:Math.atan2(-ux, -uz)};
  J.finT = J.tempo; J.fins = (J.fins || 0) + 1; H.estado = 'golpe'; H.combo = R.bate[0][1]; H.t = 0; H.bateu = false; H.fila = false; H.giroSaida = false; H.zuniu = false; H.vx = H.vz = 0; H.cargaSolta = 0; J.parado = 0; J.lento = 0; J.finalLento = 0; J.ov.classList.add('cinema', 'finaliza');
  const pula = ev => { if (A3 !== J || !J.vivo){ window.removeEventListener('keydown', pula, true); return; } if (!J.fin || J.fin.t < .15 || (ev.type === 'keydown' ? !/^(Space|Escape|Enter)$/.test(ev.code) || ev.repeat : ev.target.closest && ev.target.closest('.a3-bts'))) return; { J.fin.pula = true; if (ev.cancelable) ev.preventDefault(); ev.stopPropagation(); } }; J.fin.pulaF = pula; J.ov.addEventListener('pointerdown', pula, true); window.addEventListener('keydown', pula, true);
  if (typeof som === 'function') som('preparo', {intervalo:0, vol:1}); return true;
}
function a3FinCurva(L, t, k){ let i = 1; while (i < L.length - 1 && t > L[i][0]) i++; const a = L[i - 1], b = L[i], u = Math.max(0, Math.min(1, (t - a[0]) / Math.max(.001, b[0] - a[0]))); return a[k] + (b[k] - a[k]) * u * u * (3 - 2 * u); }
function a3FinalBate(J, F, b){
  const e = F.e, H = J.h, M = e.m3, mata = b[3] === 'mata', A = e.b.alt, dir = F.tipo === 'voadora' ? [-F.ux * .5, -1, -F.uz * .5] : F.tipo === 'quadrupede' && mata ? [-F.sx * .9, -.4, -F.sz * .9] : [-F.ux, mata && F.tipo !== 'pequena' ? -.3 : .1, -F.uz], y = e.y + (e.voa ? 1.2 : 0) + A * (b[2] === 'cabeca' ? (F.tipo === 'gigante' ? .62 : .66) : b[2] === 'perna' ? .22 : .55), p = new THREE.Vector3(e.x + F.ux * F.r * .8, Math.min(y, H.grp.position.y + 1.7), e.z + F.uz * F.r * .8);
  F.parada = J.sutil ? .03 : mata ? .13 : .075; H.combo = b[1]; const v = Math.hypot(dir[0], dir[1], dir[2]); const D = dir.map(q => q / v);
  if (mata){ e.impCrava = F.tipo === 'voadora'; e.stun = 0; e.invul = 0; e.abalo = 0; M.joelho = M.joelho ? Object.assign(M.joelho, {t:.3 * M.joelho.dur}) : null; J.cadeia = J.cadeia || 0; a3dFerir(J, e, e.hp / Math.max(1, H.atk) * 1.35, {forte:true, regiao:F.tipo === 'gigante' ? 'cabeca' : b[2], dir:D, de:H, energia:0, empurra:0}); for (const f of J.efeitos) if (f.saque) f.o.scale.multiplyScalar(.42); if (e.hp > 0 && e.vivo){ e.hp = 1; a3dFerir(J, e, 1, {forte:true, regiao:b[2], dir:D, de:H, energia:0, empurra:0}); } J.finalLento = 0; J.parado = 0; }
  else { a3BichoApanha(e, D[0], D[2], true, true, false); M.camb = null; M.joelho = {t:0, dur:3.2, bateu:false}; e.flash = 1; e.impReg = b[2]; if (typeof SOM === 'object') SOM.ataque('monstro:' + (e.sub ? 'minotauro' : e.b.som || e.tipo), 'golpe', {intervalo:0}); }
  if (typeof g3Contato === 'function' && !J.sutil) g3Contato(J, H, e, p, D, {forte:true, lider:true}); a3dTremor(J, mata ? .5 : .3); if (J.cine3) cineImpacto(J, mata ? .8 : .4, p, a3CorElemento(H)); if (typeof SOM === 'object') SOM.ataque('heroi:' + H.k, 'forte', {intervalo:0}); if (typeof som === 'function') som('pesado', {intervalo:0, vol:mata ? .9 : .5}); a3dVibrar(J, mata ? A3D_VIBRA.dano : A3D_VIBRA.forte);
  if (mata && F.tipo === 'gigante' || F.tipo === 'voadora') a3dOnda(J, e.x, e.z, a3CorElemento(H), 2 + A * .6, .5);
}
/* um quadro da finalização: substitui o passo comum enquanto dura */
function a3FinalPasso(J, real, quadro){
  const F = J.fin, H = J.h, e = F.e, R = F.R, K = H.kit || A3D_KIT_HADES; let dt = real;
  if (F.pula){ while (F.i < R.bate.length) a3FinalBate(J, F, R.bate[F.i++]); F.parada = 0; a3FinalAcaba(J, true); return false; }
  if (F.parada > 0){ F.parada -= real; dt = 0; } else if (F.i >= R.bate.length) dt *= .62 + .38 * Math.min(1, (F.t - R.bate[R.bate.length - 1][0]) / .3);   /* depois do golpe final o tempo volta aos poucos */
  F.t += dt; J.tempo += dt; if (F.i < R.bate.length && F.t >= R.bate[F.i][0]){ a3FinalBate(J, F, R.bate[F.i++]); }
  /* herói: lugar, altura e fase do golpe (0 armar, 1 contato, 2 fim) */
  const an = F.i > 0 ? R.bate[F.i - 1] : null, px = R.bate[F.i], G = K.golpes[H.combo]; let tau; if (px && (!an || F.t > an[0] + (px[0] - an[0]) * .42)){ if (H.combo !== px[1]){ H.combo = px[1]; H.zuniu = false; } const t0 = an ? an[0] + (px[0] - an[0]) * .42 : 0; tau = Math.max(0, Math.min(1, (F.t - t0) / (px[0] - t0))); tau = tau * (.55 + .45 * tau); } else tau = 1 + Math.min(1, an ? (F.t - an[0]) / .42 : 0);
  const G2 = K.golpes[H.combo], w = Math.min(1, F.t / .24), q = w * w * (3 - 2 * w), al = a3FinCurva(R.via, F.t, 1) + F.r, la = a3FinCurva(R.via, F.t, 2), ho = a3FinCurva(R.via, F.t, 3), a = F.tipo === 'pequena' ? al : F.r + (al - F.r), dd = (F.de + F.r) + (a - (F.de + F.r)) * q; H.x = F.x + F.ux * dd + F.sx * la * q; H.z = F.z + F.uz * dd + F.sz * la * q;
  H.rot = Math.atan2(F.x - H.x, F.z - H.z); if (F.tipo === 'pequena' && F.t > .36) H.rot = F.rot; H.estado = 'golpe'; H.inv = Math.max(H.inv, .3); H.bateu = tau >= 1; const alvoT = tau < 1 ? tau * G2.imp : G2.imp + (tau - 1) * (G2.dur - G2.imp) * .98; H.t = alvoT - dt * a3dPreImpacto(J, H); H.vx = H.vz = 0; const cd = [H.cdHab, H.cdEsq]; a3dAtor(J, H, null, dt); H.t = alvoT; H.cdHab = cd[0]; H.cdEsq = cd[1];
  const alt = ho * e.b.alt * (F.tipo === 'voadora' ? .75 : 1) + (F.tipo === 'voadora' ? ho * .5 : 0); if (alt > .01) H.grp.position.y += alt; if (H.capa || true) H.grp.updateMatrixWorld(true);
  /* o alvo e quem assiste */
  if (e.vivo){ e.x = F.x; e.z = F.z; e.vx = e.vz = 0; e.stun = 3; e.quebra = Math.max(e.quebra || 0, e.chefe || e.sub ? .6 : 0); } else e.t += dt; a3dVisualInimigo(J, e, dt); for (const o of J.inimigos) if (o !== e){ if (!o.vivo) o.t += dt; a3dVisualInimigo(J, o, o.vivo ? dt * .1 : dt); }
  a3dEfeitos(J, real); a3dSilhuetaPasso(J, real); if (!J.solar && typeof a3dPortoesPasso === 'function') a3dPortoesPasso(J, real); if (!J.solar && typeof a3dChamasPasso === 'function') a3dChamasPasso(J, real); if (typeof a3dTemploPasso === 'function') a3dTemploPasso(J, real); if (J.clima) J.clima(real); if (J.auraDom) J.auraDom(real); if (J.entorno && !J.solar) J.entorno.atualizar(real);
  a3FinalCam(J, F, real); if (quadro) quadro.dt += real; else a3dApresentarQuadro(J, real);
  if (F.t >= R.dur) a3FinalAcaba(J, false); return true;
}
function a3FinalCam(J, F, dt){
  const c = J.cam, H = J.h, e = F.e, A = Math.min(e.b.alt, 5.2), C = F.R.cam, ret = J.retrato, D = (2.5 + A * .92) * C.d * (ret ? 1.28 : 1), w = Math.min(1, F.t / .34 + .001), q = w * w * (3 - 2 * w), mx = (H.x + e.x) / 2, mz = (H.z + e.z) / 2, V = F.v || (F.v = new THREE.Vector3()), O = F.o || (F.o = new THREE.Vector3()), roda = .16 * F.t;
  const sx = F.sx * Math.cos(roda) + F.ux * (C.frente + Math.sin(roda)), sz = F.sz * Math.cos(roda) + F.uz * (C.frente + Math.sin(roda)), n = Math.hypot(sx, sz); V.set(mx + sx / n * D, e.y + .28 + A * C.alt * (ret ? 1.2 : 1), mz + sz / n * D);
  if (!F.alvo) F.alvo = V.clone(); F.alvo.lerp(V, 1 - Math.exp(-dt * 9)); O.set(mx, e.y + Math.max(.9, A * .46) + (H.grp.position.y - H.y) * .35, mz); if (!F.olho) F.olho = O.clone(); F.olho.lerp(O, 1 - Math.exp(-dt * 12)); const tm = a3dTremorCam(J, dt, J.tremor); J.tremor *= Math.pow(.02, dt);
  c.position.copy(F.cam0).lerp(F.alvo, q); c.position.x += tm.x; c.position.y += tm.y; c.lookAt(F.olho); const m = F.m || (F.m = new THREE.Quaternion()); m.copy(c.quaternion); c.quaternion.copy(F.q0).slerp(m, q); c.rotateZ(F.lado * .035 * q + tm.giro * .5); c.fov = F.fov0 + ((ret ? 56 : 40) - F.fov0) * q; c.updateProjectionMatrix();
  for (const o of [...J.inimigos, ...(J.aliados || [])]) if (o !== e){ const g = o.m3 ? o.m3.grp : o.grp; if (!g) continue; const px = o.x - c.position.x, pz = o.z - c.position.z, ox = F.olho.x - c.position.x, oz = F.olho.z - c.position.z, L = Math.hypot(ox, oz), f = (px * ox + pz * oz) / L, l = Math.abs(px * oz - pz * ox) / L, some = f < L - .8 && l < 1.3 && f > -1.5; if (some !== !!o.finSome){ o.finSome = some; g.visible = !some; if (some) F.escondidos.push(o); } }
}
function a3FinalAcaba(J, pulou){
  const F = J.fin, H = J.h; J.fin = null; J.ov.removeEventListener('pointerdown', F.pulaF, true); window.removeEventListener('keydown', F.pulaF, true); J.ov.classList.remove('cinema', 'finaliza'); for (const o of F.escondidos){ const g = o.m3 ? o.m3.grp : o.grp; o.finSome = false; if (g) g.visible = true; }
  H.estado = 'livre'; H.combo = 0; H.comboT = 0; H.bateu = false; H.inv = Math.max(H.inv, .45); H.vx = H.vz = 0; if (pulou){ const d = F.r + 1; H.x = F.x + F.ux * d; H.z = F.z + F.uz * d; } H.rot = Math.atan2(F.x - H.x, F.z - H.z); if (F.e.vivo) F.e.stun = Math.min(F.e.stun, .3); if (F.e.chefe || F.e.sub) J.finalLento = Math.max(J.finalLento || 0, .35);
  for (const e of J.inimigos) if (e.vivo) e.cd = Math.max(e.cd || 0, .45);   /* quem esperou não ataca no primeiro quadro */
  J.finVolta = {t:0, p:J.cam.position.clone(), q:J.cam.quaternion.clone(), fov:J.cam.fov}; J.tremor = Math.min(J.tremor, .2);
}
/* a câmera da luta assume sem corte: mistura do último plano para o plano comum */
function a3FinalCamVolta(J, dt){ const V = J.finVolta, c = J.cam; V.t += dt; const u = Math.min(1, V.t / A3_FIN.volta), q = 1 - u * u * (3 - 2 * u); c.position.lerp(V.p, q); c.quaternion.slerp(V.q, q); c.fov += (V.fov - c.fov) * q; c.updateProjectionMatrix(); if (u >= 1) J.finVolta = null; }
