/* =========================================================
   PALCO 3D DA BATALHA POR TURNOS (v1.50) — só apresentação: js/batalha/logica.js não sabe que ele existe.
   A luta começa como sempre; quando a arena fica pronta, o 3D entra numa transição curta e js/batalha/apresentacao.js
   passa a pedir os gestos a ele (`b.p3`). Barras, números e rótulos continuam no DOM, presos ao corpo projetado.
   Quem não tem forma 3D segue com a figura pintada, no lugar certo do palco.
   Se o contexto cair, a luta volta para a apresentação de antes no próximo gesto, sem perder o turno.
   ========================================================= */
const PALCO3D = {
  /* deitado: os heróis à esquerda e mais perto; em pé: os heróis embaixo, de costas, e os inimigos à frente */
  deitado:{fileira:{frente:1.4, meio:2.65, tras:3.8}, vaga:{1:[0], 2:[1.2, -1.2], 3:[2.0, 0, -2.0]}, zig:{frente:0, meio:.5, tras:-.15}, giro:.3, cam:[.72, 2.3, -10.5], alvo:[.1, 1.1, .5], fov:27},
  empe:{fileira:{frente:1.5, meio:3.15, tras:4.8}, vaga:{1:[0], 2:[.92, -.92], 3:[1.5, 0, -1.5]}, zig:{frente:0, meio:0, tras:0}, abre:{frente:.74, meio:1.18, tras:.7}, giro:1.5708, cam:[.35, 6.1, -14.6], alvo:[-.12, .2, -.35], fov:39},
  alcance:{espada:1.2, montante:1.4, lanca:1.6, tridente:1.6, glaive:1.5, clava:1.35, maca:1.2, adagas:.95},
  corrida:[190, 330],   /* ms do avanço, pela distância */
  duble:{lamina:'phaedra'},   /* a Lâmina do Érebo usa o corpo de lâminas gêmeas, em pano de noite */
};
const palco3d = b => b && b.p3 && b.p3.on && !b.fast ? b.p3 : null;
const Palco3D = (() => {
  const {lim, liso, passa, angulo} = Teatro3D, soma = (a, b, k) => a + (b - a) * k, retrato = () => telaRetrato();
  class Palco {
    constructor(b, J, arena, ensaio){
      const T = Teatro3D.T; Object.assign(this, {b, J, T, arena, ensaio, on:false, fps:60, atores:new Map(), relogio:0, golpeDir:{x:0, z:1}, ocupa:0, lento:0, escuro:0, V:Array.from({length:6}, () => new T.Vector3())});
      this.fx = efeitos3dCriar(T, J.cena, {leve:J.leve}); this.cam = {pos:new T.Vector3(), alvo:new T.Vector3(), fov:30, modo:'base', ate:0, tremor:0, tt:0, vel:4, dpos:new T.Vector3(), dalvo:new T.Vector3(), dfov:30, ini:0}; this.medidas = null; arena.sol(0, 0);
      [...b.heroes, ...b.enemies].forEach(u => this.criar(u)); this.arrumar(true);
    }
    cfg(){ return PALCO3D[retrato() ? 'empe' : 'deitado']; }
    casa(u){
      const c = this.cfg(), heroi = u.side === 'hero', n = u.pn || 1, k = Math.min(u.pk || 0, n - 1), row = u.row || 'meio', a = c.fileira[row] + (u.boss && !heroi ? .35 : 0), l = (c.vaga[n] || c.vaga[1])[k] * (c.abre && n < 3 ? c.abre[row] : 1) + c.zig[row], s = Math.sin(c.giro), q = Math.cos(c.giro), lado = heroi ? 1 : -1;
      return retrato() ? {x:l * (heroi ? 1 : 1.12), z:-a * lado * (heroi ? 1 : .92) + (heroi ? 0 : .3)} : {x:lado * q * a + s * l, z:-lado * s * a + q * l};
    }
    /* ---------- elenco ---------- */
    criar(u){
      if (this.atores.has(u) || !u.dom) return; const J = this.J, cor = ELEM[u.elem].c; let A = null;
      try {
        if (u.side === 'hero'){ const h = Teatro3D.temCorpo(u.cid) && this.prontos.has(u.cid) && Teatro3D.tomarCorpo(u.cid, this); if (h) A = new Teatro3D.Heroi(J, h, {cor, cls:u.cls, raio:.42}); }
        else if (Teatro3D.temMonstro(u.key)) A = new Teatro3D.Monstro(J, u.key, {cor, chefe:!!u.boss, escala:u.cria ? .8 : 1});
        else if (PALCO3D.duble[u.key] && this.prontos.has(PALCO3D.duble[u.key])){ const h = Teatro3D.tomarCorpo(PALCO3D.duble[u.key], this); if (h){ const ve = h.malha.material.userData.vestir; if (ve) ve('eclipse'); A = new Teatro3D.Heroi(J, h, {cor, cls:'assassino', raio:.42}); A.sombrio = true; } }
      } catch (e){ console.warn('palco: ficou a figura de', u.cid || u.key, e && (window.__pilha ? e.stack : e.message)); A = null; }
      if (!A){ A = new Teatro3D.Figura(J, {cor, altura:u.boss ? 3.1 : 1.85, raio:u.boss ? .9 : .45}); const bd = u.bd.getBoundingClientRect(), fig = u.dom.offsetWidth || 1; A.prop = fig / Math.max(20, bd.height); }
      A.u = u; this.atores.set(u, A); const c = this.casa(u); A.por(c.x, c.z); A.casa = {x:c.x, z:c.z}; this.virar(A, true); if (!u.alive){ A.morrer(); A.t = 5; if (A.e) A.sumiu = true; }
      if (!this.ensaio) this.assumir(u, A); this.sombras(); return A;
    }
    assumir(u, A){ u.dom.classList.add(A.figura ? 'p3-fig' : 'p3-vivo'); if (!A.figura){ if (u.sp && u.sp.destruir) u.sp.destruir(); u.sp = fachada(this, u, A); } }
    /* enquanto o 3D se prepara a luta segue na apresentação antiga: aqui o elenco confere quem caiu ou chegou e assume o DOM */
    vestir(){ this.ensaio = false; this.limpar(); for (const u of [...this.b.heroes, ...this.b.enemies]) if (!this.atores.has(u)) this.criar(u); else this.assumir(u, this.atores.get(u)); for (const [u, A] of this.atores) if (!u.alive && A.vivo){ A.morrer(0, 1); A.t = 5; if (u.side === 'enemy') A.sumiu = true; } }
    sombras(){ if (typeof a3SombrasLeves !== 'function') return; const ms = []; for (const A of this.atores.values()){ const m = A.malha || A.e && A.e.m3 && A.e.m3.m1; if (m && m.isMesh && m.geometry && m.geometry.index) ms.push(m); if (A.e && A.e.m3 && A.e.m3.m2 && A.e.m3.m2.geometry.index) ms.push(A.e.m3.m2); } const sl = this.J.sombrasLeves; if (sl) for (let i = sl.length - 1; i >= 0; i--) if (!sl[i].parent) sl.splice(i, 1); try { ms.forEach(m => a3SombraLeve(this.T, m, TEATRO.malhaSombra)); a3SombrasLeves(this.J, ms); } catch (e){} }
    virar(A, ja){ const c = this.cfg(), heroi = A.u.side === 'hero'; if (retrato()) A.rumo = heroi ? A.x * .07 : Math.PI + A.x * -.07; else A.rumo = Math.atan2(heroi ? -Math.cos(c.giro) : Math.cos(c.giro), heroi ? Math.sin(c.giro) : -Math.sin(c.giro)) + (heroi ? -.10 : .16); if (ja) A.giro = A.rumo; }
    arrumar(ja){ for (const [u, A] of this.atores){ const c = this.casa(u); A.casa = {x:c.x, z:c.z}; if (ja || !A.mov) A.por(c.x, c.z); this.virar(A, ja); } this.cam.modo = 'base'; this.caber(); this.enquadrar(true); this.medidas = null; }
    /* seis de cada lado ou só dois: a câmera acha o meio do grupo e abre o quanto precisa */
    caber(){ const T = this.T, c = this.cfg(), cam = new T.PerspectiveCamera(c.fov, this.asp || innerWidth / innerHeight, .1, 100), v = this.V[0], r = retrato(), borda = r ? .93 : .95; let sx = 0, k = 1; const L = [...this.atores.values()].filter(A => A.vivo || A.u.side === 'hero'); if (!L.length) return;
      for (let i = 0; i < 4; i++){ cam.position.set(c.cam[0] + sx, c.cam[1], c.cam[2]); cam.lookAt(c.alvo[0] + sx, c.alvo[1], c.alvo[2]); cam.fov = c.fov * k; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); let a = 9, b = -9; for (const A of L) for (const e of [-1, 1]){ v.set(A.casa.x + e * (A.raio + .12), 1, A.casa.z).project(cam); a = Math.min(a, v.x); b = Math.max(b, v.x); } sx -= (a + b) / 2 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect * Math.abs(c.cam[2]); k = lim(k * (b - a) / 2 / borda, .93, r ? 1.22 : 1.3); } this.ajuste = {x:sx, k}; }
    entrar(u){ if (!this.on) return; const A = this.criar(u); if (!A) return; this.caber(); if (A.e){ A.entra = .5 + (u.pk || 0) * .08; this.fx.onda(A.x, A.z, A.raio * 2.4, A.cor, .7); } }
    limpar(){ const vivos = new Set([...this.b.heroes, ...this.b.enemies]); for (const [u, A] of this.atores) if (!vivos.has(u) || !u.dom || !u.dom.isConnected){ A.dispor(); this.atores.delete(u); } }
    /* ---------- câmera ---------- */
    enquadrar(ja){ const c = this.cfg(), K = this.cam, t = this.relogio, r = retrato(), J_ = this.ajuste || {x:0, k:1}, ch = this.grande = (this.grande || 0) + (([...this.atores.values()].some(A => A.chefe && !A.sumiu) ? 1 : 0) - (this.grande || 0)) * (ja ? 1 : .03); K.dpos.set(c.cam[0] + J_.x + Math.sin(t * .21) * .32, c.cam[1] + Math.sin(t * .17 + 1) * .1, c.cam[2] + Math.sin(t * .13) * .18 - ch * (r ? .6 : .9)); K.dalvo.set(c.alvo[0] + J_.x + Math.sin(t * .21) * .08, c.alvo[1] + ch * (r ? .25 : .42), c.alvo[2]); K.dfov = c.fov * J_.k + ch * (r ? 1 : 2); if (ja){ K.pos.copy(K.dpos); K.alvo.copy(K.dalvo); K.fov = K.dfov; } }
    foco(modo, ms, o = {}){ Object.assign(this.cam, {modo, ate:this.relogio + ms / 1000, o, ini:this.relogio}); if (o.corte) this.cam.cortar = true; }
    camera(dt){
      const K = this.cam, V = this.V, r = retrato(); if (K.modo !== 'base' && this.relogio > K.ate && !K.o.fica){ if (K.o.corte) K.cortar = true; K.modo = 'base'; } this.enquadrar(); let vel = 3.2; const o = K.o || {};
      if (K.modo === 'golpe'){ const m = V[0].copy(o.a.peito(V[1])).lerp(o.b.peito(V[2]), .6), f = o.forca; K.dalvo.lerp(m, (r ? .34 : .5) * f + .08); K.dpos.lerp(V[1].copy(m).add(V[2].copy(K.dpos).sub(m).multiplyScalar(r ? .8 : .66)), .6 * f + .1); K.dfov -= 2.5 * f; vel = 6.5; }
      else if (K.modo === 'perto'){ const A = o.a, k = this.relogio - K.ini, s = o.lado || 1, d = A.altura * (r ? 2.15 : 1.42) + (A.chefe ? 1.2 : 0), g = A.giro + s * (.62 - k * .10); K.dpos.set(A.x + Math.sin(g) * d, A.altura * .42 + k * .12, A.z + Math.cos(g) * d); const lx = Math.cos(g) * s * (r ? 0 : A.altura * .34); K.dalvo.set(A.x + lx, A.altura * (r ? .62 : .74), A.z - Math.sin(g) * s * (r ? 0 : A.altura * .34)); K.dfov = (r ? 42 : 41) - k * 2; vel = 9; }
      else if (K.modo === 'vitoria'){ const k = this.relogio - K.ini, c = V[0].set(0, 0, 0); let n = 0; for (const A of this.atores.values()) if (A.u.side === 'hero' && A.vivo){ c.x += A.casa.x; c.z += A.casa.z; n++; } c.multiplyScalar(1 / (n || 1)); const g = (r ? .1 : -1.15) + Math.sin(k * .16) * .22, d = r ? 9.4 : 7.4; K.dpos.set(c.x + Math.sin(g) * d, r ? 1.7 : 1.15, c.z + Math.cos(g) * d); K.dalvo.set(c.x, r ? 1.5 : 1.35, c.z); K.dfov = r ? 46 : 32; vel = 2.2; }
      const f = K.cortar ? 1 : 1 - Math.exp(-dt * vel * Math.max(1, Math.min(2, this.b.speed * .7))); K.cortar = false; K.pos.lerp(K.dpos, f); K.alvo.lerp(K.dalvo, f); K.fov += (K.dfov - K.fov) * f;
      K.tt += dt; K.tremor *= Math.exp(-dt * 7.5); const q = K.tremor, t = K.tt, c = this.J.cam; c.position.copy(K.pos); c.position.x += Math.sin(t * 71) * q * .085; c.position.y += Math.sin(t * 59 + 1) * q * .075; c.up.set(Math.sin(t * 47) * q * .012, 1, 0); c.lookAt(K.alvo.x + Math.sin(t * 63) * q * .04, K.alvo.y + Math.sin(t * 83) * q * .05, K.alvo.z); if (Math.abs(c.fov - K.fov) > .01 || c.aspect !== this.asp){ c.fov = K.fov; c.aspect = this.asp; c.updateProjectionMatrix(); } c.updateMatrixWorld(true);
    }
    tremer(f){ this.cam.tremor = Math.max(this.cam.tremor, f); }
    /* ---------- quadro ---------- */
    visivel(){ const s = $('s-batalha'); return !!s && s.classList.contains('on') && BT === this.b; }
    tamanho(w, h){ this.asp = w / h; this.medidas = null; this.caber(); }
    quadro(dt){
      const b = this.b, J = this.J, scr = $('s-batalha'); if (!b.paused) this.relogio += dt; const lento = this.lento > 0 ? .22 : 1; if (this.lento > 0) this.lento -= dt; const ritmo = (b.paused ? 0 : b.speed || 1) * lento;
      const so = this.cam.modo === 'perto' ? this.cam.o.a : null;   /* no corte de perto só quem lança está em cena */
      const marcas = []; for (const [u, A] of this.atores){ A.ritmo = ritmo; A.oculto = !!so && A !== so || A.sumiu && !A.figura && !A.e || this.cam.modo === 'vitoria' && u.side === 'enemy'; if (ritmo) A.passo(dt); if (A.oculto){ A.grp.visible = false; continue; } if (A.sumiu && !A.figura) continue; const L = [], cl = u.dom.classList; if (A.vivo){ if (cl.contains('acting')) L.push([A.cor, 1.15, 1]); else if (u.energy >= 100) L.push([A.cor, .42 + .2 * Math.sin(this.relogio * 5), .92]); if (u.shield > 0) L.push(['#e8d08a', .5, 1.22]); if (cl.contains('taunt')) L.push(['#ff7a3c', .5, 1.08]); } marcas.push({x:A.grp.position.x, z:A.grp.position.z, r:A.raio * (A.chefe ? 1.15 : 1), sombra:A.visivel ? (A.e && !A.vivo ? Math.max(0, 1 - A.e.t) : .8) * .62 : 0, marcas:L}); }
      this.fx.marcar(marcas); this.fx.passo(dt * (ritmo || 0)); this.camera(dt); this.arena.atualizar(dt, J.cam);
      /* luz de palco: no especial o mundo escurece e a contraluz ganha a cor de quem lança */
      const alvo = scr.classList.contains('palco') ? 1 : scr.classList.contains('golpe-final') ? .45 : 0; this.escuro += (alvo - this.escuro) * Math.min(1, dt * (alvo > this.escuro ? 9 : 4)); const e = this.escuro, L = this.arena.luz; J.sol.intensity = L.sol * (so ? 1.12 : 1 - .62 * e); J.hemi.intensity = L.hemi * (1 - .42 * e); J.contra.intensity = L.contra * (1 + (so ? 1.2 : 1.9) * e); J.exposicaoK = (J.exposicao0 / .9) * (1 - .30 * e); if (this.corLuz && e > .01) J.contra.color.copy(L.corContra).lerp(this.corLuz, e * .75); else J.contra.color.copy(L.corContra);
      if (this.on) this.domSync();
    }
    domSync(){
      const M = this.medidas || (this.medidas = (() => { const f = $('field'); let y = 0, x = 0, n = f; const s = $('s-batalha'); while (n && n !== s){ x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return {x, y, W:this.J.W, H:this.J.H, perto:null}; })()), c = this.J.cam, V = this.V, perto = this.cam.modo === 'perto';
      if (M.perto !== perto){ M.perto = perto; $('field').classList.toggle('p3-perto', perto); }
      for (const [u, A] of this.atores){ const d = u.dom, voo = A.e && A.e.voa ? .5 : 0, g = A.grp.position; V[0].set(A.figura ? A.x : g.x, A.y, A.figura ? A.z : g.z).project(c); V[1].set(A.x, A.y + A.altura * (A.figura ? 1 : .94) + voo, A.z).project(c); const x = (V[0].x * .5 + .5) * M.W - M.x, y0 = (.5 - V[0].y * .5) * M.H - M.y, y1 = (.5 - V[1].y * .5) * M.H - M.y, h = Math.max(24, y0 - y1), S = A.dom || (A.dom = {});
        d.style.translate = `${x.toFixed(1)}px ${y0.toFixed(1)}px`; if (!(Math.abs(S.h - h) < 1.5)){ S.h = h; d.style.setProperty('--ph', h.toFixed(0) + 'px'); d.style.setProperty('--pw', (A.figura ? h * A.prop : Math.max(44, h * .52)).toFixed(0) + 'px'); } const zi = Math.round(600 - Math.hypot(A.x - c.position.x, A.z - c.position.z) * 20); if (S.z !== zi && Math.abs((S.z || 0) - zi) > 5){ S.z = zi; d.style.zIndex = zi; } }
    }
    /* ---------- gestos ---------- */
    dir(A, B){ const x = B.x - A.x, z = B.z - A.z, d = Math.hypot(x, z) || 1; return {x:x / d, z:z / d, d}; }
    async com(f){ this.ocupa++; try { return await f(); } finally { this.ocupa--; } }
    async lunge(b, u, t, onHit, big, blink){
      const A = this.atores.get(u), B = this.atores.get(t); if (!A || !B){ onHit(); return; }
      return this.com(async () => {
        const d = this.dir(A, B), alc = (PALCO3D.alcance[A.arma || 'espada'] || 1.15) + B.raio * .75 + (A.e ? A.raio * .7 - .1 : 0) + (B.chefe ? .1 : 0), px = B.x - d.x * alc, pz = B.z - d.z * alc, dist = Math.max(0, d.d - alc), corre = lim(dist * 46, PALCO3D.corrida[0], PALCO3D.corrida[1]), D = big ? .6 : A.e ? .46 : A.cls === 'tanque' ? .54 : A.cls === 'assassino' ? .38 : .46;
        A.olhar(B.x, B.z); const combo = u.comboVis = ((u.comboVis | 0) + 1) % (big ? 1 : 2);
        const prep = big ? 190 : A.e ? 130 : A.cls === 'assassino' ? 70 : 110; if (A.ir){ A.ir('esq'); A.t = .2; } this.foco('golpe', prep + corre + 620, {a:A, b:B, forca:big ? 1.1 : .5});
        await sleep(b, prep);
        if (blink){ som('esquiva'); const p = A.peito(this.V[3]); this.fx.brasas(p.setY(.2), A.cor, 16, .4, 1.6, .5); this.fx.onda(A.x, A.z, 1.1, A.cor, .4); A.visivel = false; await sleep(b, 90); A.por(B.x + d.x * alc * .92, B.z + d.z * alc * .92); A.olhar(B.x, B.z, true); A.visivel = true; this.fx.brasas(A.peito(this.V[3]).setY(.2), A.cor, 14, .4, 1.6, .5); d.x *= -1; d.z *= -1; A.atacar(200, {combo:2, dur:D}); await sleep(b, 200); }
        else { somUnidade(u, 'golpe'); if (A.ir) A.ir('livre'); A.mover(px, pz, corre, {arco:big ? .5 : A.key === 'lobo' ? .35 : 0}); if (dist > 1.5 && A.vivo) this.poeira(A.x, A.z); const contato = corre + (big ? 90 : 60); A.atacar(contato, {combo:big ? 2 : combo, dur:D, forte:big, lateral:!big && combo === 1}); await sleep(b, contato); }
        this.golpeDir = d; this.quem = u; somUnidade(u, big ? 'forte' : 'acerto'); if (big) som('pesado', {intervalo:90}); const viva = t.alive; onHit(); this.contato(A, B, d, big, combo ? -1 : 1);
        const hs = big ? 105 : u.side === 'hero' ? ({tanque:75, guerreiro:60, assassino:40}[u.cls] || 50) : u.boss ? 70 : 40; A.pausar(hs); B.pausar(hs);
        await sleep(b, (big ? 330 : 170) + hs); if (!A.vivo) return;
        if (A.ir) A.ir('esq'); A.mover(A.casa.x, A.casa.z, 270, {arco:blink ? .1 : .42, ease:'volta', anda:!A.ir}); this.cam.ate = Math.min(this.cam.ate, this.relogio + .08); await sleep(b, 270); if (A.ir && A.vivo && A.estado === 'esq') A.ir('livre'); this.virar(A);
      });
    }
    contato(A, B, d, big, lado){ const V = this.V, p = B.peito(V[3]); p.x -= d.x * B.raio * .7; p.z -= d.z * B.raio * .7; const c = this.J.cam; this.fx.corte(p, A.cor, big, lado, c); this.fx.impacto(p, A.cor, big ? 2.6 : 1.5, c); this.fx.faiscas(p, A.cor, big ? 26 : 13, big ? 7.5 : 5, d); this.tremer(big ? 1 : .34); if (big){ this.fx.onda(B.x, B.z, 2.7, A.cor, .6); cineImpacto(this.J, .8, p, null); this.poeira(B.x, B.z); } }
    poeira(x, z){ const v = this.V[4]; for (let i = 0; i < 7; i++){ const a = Math.random() * 6.28; v.set(x, .08, z); this.fx.solta(v, Math.cos(a) * 1.7, .5 + Math.random() * .8, Math.sin(a) * 1.7, .4 + Math.random() * .25, [.34, .27, .2], .25); } }
    async shoot(b, u, t, type, onHit){
      const A = this.atores.get(u), B = this.atores.get(t); if (!A || !B){ onHit(); return; }
      return this.com(async () => { const solta = type === 'arrow' ? 330 : type === 'heal' ? 240 : 250; if (A !== B) A.olhar(B.x, B.z); if (type === 'heal' && A.ir) A.ir('hab'); else A.conjurar(solta); if (type !== 'heal') this.foco('golpe', 900, {a:A, b:B, forca:.36});
        await sleep(b, solta); await this.voa(b, u, A, B, type); this.golpeDir = this.dir(A, B); this.quem = u; onHit(); if (type !== 'heal'){ somUnidade(u, 'acerto', {intervalo:60}); this.acerto(A, B, type); } await sleep(b, 190); this.virar(A); });
    }
    acerto(A, B, type){ const p = B.peito(this.V[3]), d = this.golpeDir; p.x -= d.x * B.raio * .5; p.z -= d.z * B.raio * .5; this.fx.impacto(p, A.cor, type === 'arrow' ? 1.2 : 1.9, this.J.cam); this.fx.faiscas(p, A.cor, type === 'arrow' ? 10 : 18, 4.6, d, type === 'arrow' ? 1 : .4); if (type !== 'arrow') this.fx.onda(B.x, B.z, 1.5, A.cor, .5); this.tremer(.28); B.pausar(type === 'arrow' ? 45 : 35); }
    async voa(b, u, A, B, type){ if (type === 'heal') som('cura', {intervalo:60}); else somUnidade(u, 'disparo', {intervalo:60}); const de = A.ponta(this.V[0]).clone(), cr = type === 'heal' ? '#d6e08c' : A.cor, ate = B.peito(this.V[1]).clone(); this.fx.impacto(de, cr, .8, this.J.cam); const ms = lim(de.distanceTo(ate) * (type === 'arrow' ? 26 : 42), 130, type === 'arrow' ? 260 : 380); this.fx.projetil(de, ate, cr, type, ms, null, this.J.cam); await sleep(b, ms); }
    async volley(b, u, foes, type, onHit){
      const A = this.atores.get(u); if (!A){ foes.forEach(onHit); return; }
      return this.com(async () => { A.conjurar(type === 'arrow' ? 330 : 260); await sleep(b, type === 'arrow' ? 330 : 260); await Promise.all(foes.map((t, i) => { const B = this.atores.get(t); return new Promise(r => setTimeout(r, i * 70 / b.speed)).then(() => B ? this.voa(b, u, A, B, type) : null).then(() => { this.quem = u; if (B) this.golpeDir = this.dir(A, B); onHit(t); somUnidade(u, 'acerto', {intervalo:50}); if (B) this.acerto(A, B, type); }); })); await sleep(b, 250); });
    }
    /* o corte de câmera do especial: perto e de baixo, o nome do golpe na tela e a luz do elemento */
    async cutIn(b, u, skill){
      const A = this.atores.get(u), el = $('cutin'), vk = u.cid || u.key || u.name; b.cutVisto = b.cutVisto || {}; const rep = !!b.cutVisto[vk]; b.cutVisto[vk] = 1; this.corLuz = new this.T.Color(ELEM[u.elem].c).convertSRGBToLinear(); { const m = Math.max(this.corLuz.r, this.corLuz.g, this.corLuz.b, .01); this.corLuz.multiplyScalar(1 / m); }
      som('especial'); somUnidade(u, 'especial'); if (u.side === 'hero') SOM.falar(u.cid, {atraso:.12}); if (!A) return sleep(b, 260);
      return this.com(async () => { if (A.ir){ A.ir('esp'); } else if (A.e) A.e.ruge = 1.2; this.fx.onda(A.x, A.z, A.raio * 4.2, A.cor, 1.3, 1); this.fx.brasas(this.V[4].set(A.x, .1, A.z), A.cor, 34, A.raio * 2.6, 1.2, 1);
        if (rep || especialSemAnimacao() || u.side !== 'hero' && !u.boss){ this.foco('golpe', 420, {a:A, b:A, forca:.7}); fxNum(b, u, skill, 'st hab-nome', ELEM[u.elem].c); await sleep(b, 300); return; }
        el.className = 'cutin ci-3d ci-' + u.side; el.style.setProperty('--ec', ELEM[u.elem].c); el.innerHTML = `<div class="ci-txt"><small>${u.name}</small><b>${skill}</b></div>`; void el.offsetWidth; el.classList.add('on'); if (A.ir) A.segura = .82; this.foco('perto', 5000, {a:A, corte:true, lado:u.side === 'hero' ? 1 : -1, fica:true}); this.tremer(.25);
        try { await sleep(b, 620); this.fx.brasas(this.V[4].set(A.x, .1, A.z), A.cor, 26, A.raio * 2, 1.6, .8); this.tremer(.5); await sleep(b, 330); } finally { A.segura = 0; el.classList.remove('on'); this.cam.modo = 'base'; this.cam.cortar = true; } });
    }
    /* ---------- reações pedidas pela apresentação ---------- */
    apanhar(u, k, crit){ const A = this.atores.get(u); if (!A || !A.vivo) return; const d = this.golpeDir; A.apanhar(d.x, d.z, k, crit); if (k > 1.4) this.poeira(A.x, A.z); }
    morrer(u){ const A = this.atores.get(u); if (!A) return; const d = this.golpeDir, p = A.peito(this.V[5]); A.morrer(d.x, d.z); this.fx.impacto(p, A.cor, A.chefe ? 4 : 2, this.J.cam); this.fx.faiscas(p, A.cor, 20, 5, d, .6); this.tremer(A.chefe ? 1.2 : .45); if (u.side === 'enemy') setTimeout(() => { if (!A.e) A.sumiu = true; if (this.on){ this.poeira(A.x, A.z); this.fx.brasas(this.V[5].set(A.x + d.x * .5, .1, A.z + d.z * .5), A.cor, A.chefe ? 60 : 26, A.raio * 1.7, A.altura * .35, 1.2); this.tremer(A.chefe ? .8 : .2); } }, (A.chefe ? 900 : 620) / this.b.speed); }
    final(u){ this.lento = .55; const A = [...this.atores.values()].find(x => !x.vivo && x.u.side === 'enemy' && x.e && x.e.t < .1), B = this.quem && this.atores.get(this.quem); if (A && B) this.foco('golpe', 1100, {a:B, b:A, forca:1.15}); cineImpacto(this.J, 1, A ? A.peito(this.V[5]) : null, null); }
    vitoria(){ this.foco('vitoria', 1e6, {fica:true}); for (const A of this.atores.values()) if (A.u.side === 'hero'){ A.guardaAlvo = 0; } }
    cura(u){ const A = this.atores.get(u); if (!A) return; this.fx.onda(A.x, A.z, 1.25, '#d6e08c', .8, 1); this.fx.brasas(this.V[5].set(A.x, .1, A.z), '#d6e08c', 14, .6, 1.4, .8); A.flash = Math.max(A.flash, .35); }
    onda(lado, cor){ let x = 0, z = 0, n = 0; for (const A of this.atores.values()) if (A.u.side === (lado === 'enemy' ? 'enemy' : 'hero') && A.vivo){ x += A.x; z += A.z; n++; } if (!n) return; this.fx.onda(x / n, z / n, 4.6, cor, .9); this.fx.onda(x / n, z / n, 3.2, cor, 1.2, 1); this.fx.brasas(this.V[5].set(x / n, .1, z / n), cor, 44, 3, 1, 1); this.tremer(.5); }
    estouro(z, cor, tam){ let m = null, q = 80; for (const [u, A] of this.atores){ const c = center(this.b, u), d = Math.hypot(c.x - z.x, c.y - z.y); if (d < q){ q = d; m = A; } } if (!m) return false; const p = m.peito(this.V[5]); this.fx.impacto(p, cor, lim(tam / 58, .8, 3), this.J.cam); this.fx.faiscas(p, cor, tam > 100 ? 16 : 8, 4, null, .4); return true; }
    status(u){ const A = this.atores.get(u); if (!A) return; const s = k => u.status.some(x => x.t === k), rgb = c => { const q = this.fx.cor(c); return {r:q[0], g:q[1], b:q[2]}; }; A.tinta = s('petrificado') ? {...rgb('#8d857a'), f:.02, escuro:.45} : s('congelado') ? {...rgb('#bfe8ff'), f:.18} : s('queimadura') ? {...rgb('#ff6a22'), f:.10} : s('veneno') ? {...rgb('#9ac23c'), f:.08} : s('maldicao') ? {...rgb('#a04cf0'), f:.10} : s('ofuscado') ? {...rgb('#ffe9a8'), f:.10} : s('agarrado') ? {...rgb('#50aad2'), f:.10} : A.sombrio ? {...rgb('#8a3cf0'), f:.05, escuro:.25} : null; }
    entrada(){
      const r = retrato(), c = this.cfg(); this.enquadrar(true); if (!this.b.cancel){ const K = this.cam; K.pos.set(c.cam[0] - (r ? 0 : 3.4), c.cam[1] * .42, c.cam[2] * .82); K.alvo.set(r ? 0 : -1.2, 1.25, 1.5); K.fov = c.fov + 6; }
      for (const [u, A] of this.atores){ u.dom.classList.remove('entrando'); if (!A.vivo) continue; const heroi = u.side === 'hero', at = ({frente:0, meio:1, tras:2}[u.row] || 0) * 90 + (u.pk || 0) * 50, dx = A.casa.x, dz = A.casa.z;
        if (heroi){ const ex = r ? 0 : 3.6, ez = r ? -3.4 : -1.4; A.por(dx + ex, dz + ez); A.olhar(dx - ex, dz - ez, true); A.depois(at, () => { A.mover(dx, dz, 620, {ease:'volta'}); A.depois(640, () => this.virar(A)); }); }
        else if (u.boss && A.e){ A.visivel = false; A.depois(this.b.chefeIntro ? 1300 : 380, () => { A.visivel = true; A.por(dx, dz); A.mover(dx + .001, dz, 340, {arco:0}); A.entra = .02; A.y = 0; this.fx.onda(dx, dz, 4.4, A.cor, .8); this.fx.faiscas(this.V[5].set(dx, .3, dz), A.cor, 30, 7); this.poeira(dx, dz); this.poeira(dx, dz); this.tremer(1.3); som('pesado', {intervalo:0, vol:.8}); A.e.ruge = 1.3; }); }
        else if (A.e) A.entra = .5 + at / 1000; }
    }
    ativar(){
      if (this.on || BT !== this.b || this.b.fast) return; this.on = true; const scr = $('s-batalha'); scr.classList.add('p3'); if ([...this.atores.values()].some(A => A.u.dom.classList.contains('entrando'))) $('field').classList.add('p3-espera'); else for (const A of this.atores.values()) if (A.ir) A.t = Math.random(); this.status2(); this.domSync();
      const cv = Teatro3D.canvas; if (cv && cv.animate) cv.animate([{opacity:0}, {opacity:1}], {duration:420, easing:'ease-out'});
    }
    status2(){ for (const u of this.atores.keys()) this.status(u); }
    fechar(){ this.on = false; const s = $('s-batalha'); if (s) s.classList.remove('p3'); const f = $('field'); if (f) f.classList.remove('p3-perto', 'p3-espera'); if (this.b.p3 === this) this.b.p3 = null; for (const A of this.atores.values()) try { A.dispor(); } catch (e){} this.atores.clear(); if (Teatro3D.base){ const J = this.J; for (const k of ['texEsp']) if (J[k]) J[k].forEach(t => t.dispose()); for (const k in J.vistas3d || {}) J.vistas3d[k].V.forEach(v => v.t.dispose()); for (const k in J.geo3d || {}) J.geo3d[k] && J.geo3d[k].dispose(); for (const k in J.geo3dL || {}) J.geo3dL[k] && J.geo3dL[k].dispose(); this.arena.dispor(); Teatro3D.descartar(J.cena); J.sombrasLeves = null; } Teatro3D.sair(this); }
    /* o contexto caiu ou a luta saiu da placa: a figura pintada volta para o lugar */
    perdeu(){ const b = this.b, vale = BT === b && !b.over; this.fechar(); if (vale){ $('field').querySelectorAll('.unit').forEach(n => n.remove()); [...b.heroes, ...b.enemies].forEach(u => { if (u.side === 'hero' || u.alive){ placeUnit(b, u); if (!u.alive) u.dom.classList.add('dead'); } }); } }
  }
  /* a apresentação e a lógica falam com `u.sp` (acao, congelar…): no palco quem responde é o corpo 3D */
  const fachada = (P, u, A) => { let pose = 'idle'; const f = {
    acao(n){ pose = n; if (n === 'habilidade' && A.vivo){ if (A.ir && A.estado !== 'esp') A.ir('hab'); else if (A.e) A.conjurar(300); } else if (n === 'vitoria'){ A.vencer(); if (u.side === 'hero') P.vitoria(); } else if (n === 'reviver'){ A.reviver(); } else if (n === 'derrota' && A.vivo) A.morrer(0, 1); return f; },
    get pose(){ return pose; }, ferido(){ return f; }, congelar(ms){ if (ms > 1e5) A.preso = true; else A.pausar(ms); return f; }, degelar(){ A.preso = false; return f; }, clarao(v){ A.flash = Math.max(A.flash, v); return f; }, virar(){ return f; }, luz(){ return f; }, luzAtual(){ return null; }, destruir(){}, mov:{golpe:{}}, estado:{}, corpo(){ return null; }}; return f; };

  /* ---------- abrir ---------- */
  const chaves = b => ({herois:[...new Set([...b.heroes.map(u => u.cid), ...b.enemies.map(u => PALCO3D.duble[u.key])].filter(k => k && Teatro3D.temCorpo(k)))], feras:[...new Set(b.enemies.map(u => u.key))]});
  async function carregar(J, L){ const [m, , ...h] = await Promise.all([a3MundoCarregar(J), Teatro3D.carregarMonstros(L.feras), ...L.herois.map(k => Teatro3D.carregarCorpo(k))]); return {mundo:m, prontos:new Set(L.herois.filter((k, i) => h[i]))}; }
  const abrir = (b, o) => Teatro3D.segurar(() => montar(b, o));
  async function montar(b, o){
    if (b.fast || b.colosso || !Teatro3D.disponivel()) return; const base = await Teatro3D.abrir(), vale = () => base && Teatro3D.base === base && BT === b && !b.cancel && !b.fast && !b.over; if (!vale()) return;
    const nome = arena3dReceita(b.mode === 'afk' ? {chapter:S.chapter, stage:S.stage} : o), J = Teatro3D.criarJ(); J.nivel = arena3dNivel(ARENA3D.receitas[nome].dom); let P = null;
    try { const L = await carregar(J, chaves(b)); if (!vale()) return; if (!L.mundo) throw new Error('cenário não carregou'); const T = Teatro3D.T;
      const arena = await arena3dMontar(J, T, nome, (a, r) => Math.cos(a) < (retrato() ? -.55 : -.38), Teatro3D.folga); if (!vale()){ Teatro3D.descartar(J.cena); return; }
      Palco.prototype.prontos = L.prontos; P = new Palco(b, J, arena, true); P.asp = J.cam.aspect = innerWidth / innerHeight; P.caber(); P.enquadrar(true); P.camera(.016); P.fx.aquecer(J.cam); await Teatro3D.aquecer(J, vale); if (!vale()){ P.fechar(); return; }
      b.p3 = P; await Teatro3D.folga(); for (let i = 0; i < 80 && b.movendo > 0 && vale(); i++) await new Promise(r => setTimeout(r, 50)); if (!vale() || b.p3 !== P){ P.fechar(); return; }
      P.vestir(); Teatro3D.entrar(P, $('s-batalha'), $('bfBg').nextSibling);
      P.ativar(); }
    catch (e){ console.warn('Palco 3D indisponível:', e); if (P) P.fechar(); }
  }
  /* na tela da História e na Central, baixa antes o que a luta vai pedir */
  let adiantou = '';
  async function adiantar(o = {}){ if (!Teatro3D.disponivel()) return; const nome = arena3dReceita(o), k = nome + '|' + (S.team || []).join(); if (adiantou === k) return; adiantou = k; try { await loadThree(); await a3MundoCarregar({nivel:arena3dNivel(ARENA3D.receitas[nome].dom), contexto:Object.create(WebGL2RenderingContext.prototype)}); if (typeof MODELOS_MONSTROS !== 'object') await carregarMalhasAscensao(); for (const c of S.team || []) if (c) await Teatro3D.carregarCorpo(c); } catch (e){ adiantou = ''; } }
  return {abrir, adiantar, fechar(b){ if (b && b.p3) b.p3.fechar(); }};
})();
/* a carga da próxima luta começa na tela em que ela é escolhida */
{ const abre = openScreen; openScreen = function(n){ const r = abre.apply(this, arguments); if (n === 'historia' && typeof S === 'object') setTimeout(() => { if ($('s-historia').classList.contains('on')) Palco3D.adiantar({chapter:S.chapter, stage:Math.min(30, (S.stage || 0) + 1)}); }, 500); return r; }; }
