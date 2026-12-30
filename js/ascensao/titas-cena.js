/* =========================================================
   v1.44 (rodada 12): APRESENTAÇÃO DOS TITÃS NA LUTA (pedido do dono: "melhoria no design dos chefes titãs da Ascensão").
   O corpo e a arte ficam com o agente dos moldes; aqui só a cena, com o mesmo corpo de hoje:
   - ENTRADA de cada titã (na travessia ou, sem ela, na cena de entrada): cresce até o tamanho final, tomada de câmera própria, rajada do elemento
     (luz, areia, fogo, maré, lava, veneno ou trovão), rugido com tremor e o título ("O Senhor da Luz").
   - ASSINATURA nos golpes: o ciclo comum (soco, varredura, chuva, cone) ganha uma forma própria e legível por titã
     (o Hipérion é a referência e fica como está; o Cronos já tem golpes próprios), com marcas extras que caem DEPOIS do
     golpe principal (a ordem se lê no chão: primeiro o centro, depois o resto).
   - REAÇÃO: faísca do elemento no núcleo a cada golpe sofrido; o tronco tomba para o lado de onde veio o golpe;
     postura quebrada com estrondo, câmera lenta curta e frase própria.
   - MORTE em três tempos, como o corpo já faz (agonia, tomba, afunda): câmera lenta mais longa, rajada do elemento na
     agonia, estrondo na queda e a frase final.
   Tempos em segundos; distâncias em metros. TODOS os números são PROVISÓRIOS.
   ========================================================= */
const A3_TITA_CENA = {
  hiperion:{cor:0xffc35a, fx:'#ffb04a', entra:'luz', golpe:null, som:'luz',
    quebra:'Hipérion cai de joelhos', morte:'A luz de Hipérion se apaga', cam:[0, 0, 0]},
  cronos:{cor:0xe2ad60, fx:'#c9a27a', entra:'areia', golpe:null, som:'terra',
    quebra:'Cronos perde o compasso', morte:'O tempo de Cronos acabou', cam:[-.6, -.3, .4]},
  tifao:{cor:0xff5820, fx:'#ff5a2a', entra:'fogo', golpe:'anel', som:'fogo',
    quebra:'Tifão desaba sobre as brasas', morte:'A caldeira de Tifão se cala', cam:[.8, .5, -.6]},
  kraken:{cor:0x38dfef, fx:'#c8f0ff', entra:'mare', golpe:'tentaculo', som:'agua',
    quebra:'O Kraken solta os tentáculos', morte:'O Kraken afunda no abismo', cam:[0, -.9, -.4]},
  encelado:{cor:0xff6a2a, fx:'#ff7a2a', entra:'lava', golpe:'fenda', som:'terra',
    quebra:'Encélado cai sobre as correntes', morte:'O Etna sepulta Encélado', cam:[-.9, .3, .3]},
  equidna:{cor:0xba7de0, fx:'#8f7bff', entra:'veneno', golpe:'bote', som:'sombra',
    quebra:'Équidna se enrola, ferida', morte:'A Mãe dos Monstros tomba', cam:[.6, -.4, .2]},
  hecatonquiro:{cor:0x95aff8, fx:'#c8f0ff', entra:'trovao', golpe:'punhos', som:'trovao',
    quebra:'Os cem braços cedem', morte:'O Hecatonquiro desaba', cam:[0, .9, -1.1]}
};
/* entrada (tempo da travessia): rajada, rugido e crescimento; escala inicial do corpo; semTravessia: onde a cena de entrada começa nesse relógio */
const A3_TITA_ENTRADA = {rajada:1.05, rugido:1.65, cresceDe:1, cresceAte:2.4, escala:.86, semTravessia:.76, titulo:1400};   /* titulo: ms do nome do titã (some com o plano aberto, antes de cair sobre o rosto na luta) */
/* reação: intervalo das faíscas, tombo lateral (rad) e câmera lenta da postura quebrada */
const A3_TITA_REAGE = {faisca:.12, lado:.07, lentoQuebra:.4};
/* morte (tempo da morte, e.t): câmera lenta, rajada na agonia, estrondo da queda e frase */
const A3_TITA_MORTE = {lento:1.9, rajada:.4, queda:1.75, frase:2.3};
/* marcas extras dos golpes: atraso depois do principal, raio, fração do dano */
const A3_TITA_MARCAS = {anel:{n:6, folga:1.9, r:1.15, atraso:.5, mult:.5},
  fenda:{n:4, passo:2.2, r:1, atraso:.18, mult:.5}, punhos:{dist:3.4, rel:.7, atraso:.3, mult:.6}, bote:{larg:.8, n:3, r:1.1, atraso:.3, mult:.45},
  tentaculo:{larg:1.4}};

const a3TitaDe = e => e && e.b && e.b.tita ? A3_TITA_CENA[e.tipo] || A3_TITA_CENA.hiperion : null;
/* rajada do elemento num ponto (entrada, agonia) */
function a3TitaRajada(J, C, x, y, z, forca){
  const T = THREE, p = new T.Vector3(x, y, z), f = forca || 1;
  a3dOnda(J, x, z, C.cor, 9 * f, .9); a3dOnda(J, x, z, C.cor, 5 * f, .6);
  a3dFx(J, 'vfx/neutro-explosao', C.fx, p, 5 * f, .6);
  if (C.entra === 'luz'){ a3dFaiscas(J, p, 30, 0xffe6a0, 2.2 * f); a3dFx(J, 'vfx/hades-impacto', '#ffd27a', p, 7 * f, .5); }
  else if (C.entra === 'areia'){ a3dPoeira(J, x, z, 30, 1.8 * f, {cor:0xc8a060, sobe:2.4}); a3dFaiscas(J, p, 16, 0xf0d08a, 1.4 * f); }
  else if (C.entra === 'fogo'){ for (let i = 0; i < 5; i++){ const a = i * 1.2566; a3dFx(J, 'vfx/neutro-explosao', '#ff7a2a', new T.Vector3(x + Math.cos(a) * 4 * f, y - 1, z + Math.sin(a) * 2.5 * f), 3.2 * f, .5); } a3dLascas(J, x, z, J.leve ? 8 : 16, 1.4 * f); }
  else if (C.entra === 'mare'){ a3dPoeira(J, x, z, 34, 2 * f, {cor:0x7ff6ec, sobe:3}); a3dOnda(J, x, z, 0xc8f0ff, 12 * f, 1.2); }
  else if (C.entra === 'lava'){ a3dLascas(J, x, z, J.leve ? 10 : 22, 1.8 * f); a3dFaiscas(J, p, 34, 0xff7a2a, 2.4 * f); }
  else if (C.entra === 'veneno'){ a3dPoeira(J, x, z, 28, 1.6 * f, {cor:0x8a4aa8, sobe:1.6}); a3dFaiscas(J, p, 14, 0xd989ff, 1.2 * f); }
  else if (C.entra === 'trovao'){ a3dFaiscas(J, p, 26, 0xe0ecff, 2.2 * f);
    if (typeof a3Relampago === 'function') for (const d of [-1, 1]) a3Relampago(J, [new T.Vector3(x + d * 5, y + 14, z + 2), new T.Vector3(x + d * 3.5, y + 2, z - 1)], .5); }
  if (typeof som === 'function') som(C.som, {intervalo:200});
}
/* por quadro, no fim da animação do corpo (hiperion.js): entrada, faíscas, tombo lateral, postura quebrada e morte */
function a3TitaCenaPasso(J, e, S){
  const C = a3TitaDe(e); if (!C || !S || !S.torso) return;
  if (S.cenarioBrilho && e.tipo !== 'kraken') S.cenarioBrilho.material.color.setScalar(.72 + .28 * Math.sin(J.tempo * A3_TITA_CENARIO.pulso));   /* brasa e lava pulsam */
  const E = A3_TITA_ENTRADA, V = J.travessia, ss = THREE.MathUtils.smoothstep;
  const tp = S.torso.getWorldPosition(S.cenaPos || (S.cenaPos = new THREE.Vector3()));
  /* entrada: no relógio da travessia; sem travessia (treino, revanche), no da cena de entrada, deslocado para casar com ela */
  const tE = V ? V.t : J.intro && J.intro.e === e ? J.intro.t + E.semTravessia : null;
  if (tE != null && e.vivo){
    if (!S.t3) S.raiz.scale.setScalar(E.escala + (1 - E.escala) * ss(tE, E.cresceDe, E.cresceAte));   /* o titã novo emerge por conta própria (titas-atos.js) */
    if (!S.cenaRajada && tE >= E.rajada){ S.cenaRajada = true; a3TitaRajada(J, C, tp.x, S.piso + 1, tp.z - 3, 1); a3dTremor(J, .35); }
    if (!S.cenaRugido && tE >= E.rugido){ S.cenaRugido = true; e.ruge = Math.max(e.ruge || 0, 1.3);
      if (typeof SOM === 'object') SOM.ataque('monstro:' + e.tipo, 'especial'); a3dTremor(J, .8); a3dVibrar(J, A3D_VIBRA.forte);
      const tm = A3_COLOSSO_TEMAS[e.tipo]; if (tm) a3dAviso(`<small>${tm.lugar}</small>${tm.titulo}`, A3_TITA_ENTRADA.titulo, 'chefe'); }
  } else if (S.raiz.scale.x !== 1 && e.vivo) S.raiz.scale.setScalar(1);
  /* faísca do elemento no núcleo a cada golpe sofrido (com intervalo) */
  if (e.vivo && S.cenaHp != null && e.hp < S.cenaHp && !(J.tempo - (S.cenaFaisca ?? -9) < A3_TITA_REAGE.faisca)){
    S.cenaFaisca = J.tempo; a3dFaiscas(J, S.nucleo.position.clone(), 3, C.cor, .9); }
  S.cenaHp = e.hp;
  /* o tronco tomba para o lado de onde veio o golpe (direção guardada em a3dFerir) */
  if (e.vivo) S.torso.rotation.z -= A3_TITA_REAGE.lado * Math.min(1, e.flash || 0) * (e.impX || 0);
  /* postura quebrada: uma vez por quebra */
  if (S.quebrou != null && S.cenaQuebra !== S.quebrou){ S.cenaQuebra = S.quebrou;
    J.perigos = (J.perigos || []).filter(p => p.fonte !== e || !p.elemento || (a3dPerigoSome(J, p), false));   /* as marcas extras do golpe interrompido somem */
    a3dOnda(J, tp.x, S.z, C.cor, 10, .8); a3dLascas(J, tp.x, S.z, J.leve ? 8 : 16, 1.3); a3dPoeira(J, tp.x, S.z, 18, 1.2);
    a3dTremor(J, .75); a3dVibrar(J, A3D_VIBRA.forte); J.finalLento = Math.max(J.finalLento || 0, A3_TITA_REAGE.lentoQuebra);
    if (typeof som === 'function') som('pesado', {intervalo:200});
    a3dAviso(`<small>Postura quebrada</small>${C.quebra}`, 1500, 'quebra'); }
  /* morte em três tempos */
  if (!e.vivo){ const M = A3_TITA_MORTE;
    if (!S.cenaMorte){ S.cenaMorte = 1; J.ov.classList.add('tita-morto'); for (const c of J.inimigos) if (c !== e && c.vivo){ c.invul = 0; a3dFerir(J, c, 1e9, {forte:true}); }   /* v1.60: as crias caem com o titã e a barra dele sai */
      J.finalLento = Math.max(J.finalLento || 0, M.lento); a3dVibrar(J, A3D_VIBRA.forte); }
    if (S.cenaMorte === 1 && e.t >= M.rajada){ S.cenaMorte = 2; a3TitaRajada(J, C, tp.x, tp.y, tp.z, 1.3); a3dTremor(J, .6); }
    if (S.cenaMorte === 2 && e.t >= M.queda){ S.cenaMorte = 3; a3dOnda(J, 0, S.centro, C.cor, 14, 1.2); a3dLascas(J, 0, S.centro + 3, J.leve ? 12 : 26, 2);
      a3dPoeira(J, 0, S.centro + 3, 26, 2, {cor:0x2b2326, sobe:2}); a3dTremor(J, 1); if (typeof som === 'function') som('pesado', {intervalo:0}); }
    if (S.cenaMorte === 3 && e.t >= M.frase){ S.cenaMorte = 4; const tm = A3_COLOSSO_TEMAS[e.tipo];
      a3dAviso(`<small>${tm ? tm.titulo : ''}</small>${C.morte}`, 2600, 'chefe'); } }
}
/* v1.44 (crítica 1.42: "em pé, a câmera corta a cabeça ou os ombros"): PLANO INTEIRO do titã na entrada e na morte.
   Na travessia (e, sem ela, na cena de entrada) o voo antigo, colado no rosto, dá lugar a uma grua: a câmera começa baixa,
   longe o bastante para caber o titã inteiro entre as faixas de cinema, e sobe enquanto ele cresce e ruge. Na morte, o mesmo
   plano aberto mostra a queda inteira. A distância sai da altura da cabeça e do campo de visão (retrato e paisagem).
   altura: cabeça→topo da coroa; larg: largura do corpo com os braços (× altura); folga: margem; sobe/olha: altura da câmera
   e do alvo (× altura) no começo e no fim da grua; grua: segundos da subida. Números PROVISÓRIOS. */
const A3_TITA_PLANO = {altura:1.75, larg:1.15, folga:1.15, sobe:[.08, .42], olha:[.62, .5], grua:1.9, morte:[.5, 8, 9]};
/* o voo antigo da travessia fica parado na posição de luta (o plano entra por cima, depois do lookAt) */
function a3TitaCamEntrada(J, S, ret, t){ return S.aux.copy(J.cam.position); }
function a3TitaCamPlano(J, S, c, ret, f){
  const e = J.chefeAtual || S.chefe, C = e && a3TitaDe(e); if (!C || !S.cabeca) return;
  const P = A3_TITA_PLANO, ss = THREE.MathUtils.smoothstep, I = J.intro, V = J.travessia;
  let w = 0, k = 1;
  if (!e.vivo){ w = ss(e.t, 0, P.morte[0]) * (1 - ss(e.t, P.morte[1], P.morte[2])); }
  else if (V){ w = f; k = ss(V.t - A3_TITA_ENTRADA.semTravessia, 0, P.grua); }
  else if (I && I.e === e){ const q = I.t / I.dur; w = Math.sin(Math.min(1, q * 3) * Math.PI / 2) * (q > .78 ? Math.max(0, (1 - q) / .22) : 1); k = ss(I.t, 0, P.grua); }
  if (w <= .001) return;
  const cab = S.cabeca.getWorldPosition(S.planoCab || (S.planoCab = new THREE.Vector3()));
  const alto = S.t3 ? S.C3.cfg.alto || 17 : Math.max(5, (cab.y - S.piso) * P.altura / Math.max(.5, S.raiz.scale.x)), tx = e.vivo ? cab.x : 0, tz = e.vivo ? cab.z : S.z + 3;
  const vf = THREE.MathUtils.degToRad(c.fov) / 2, hf = Math.atan(Math.tan(vf) * c.aspect), util = J.ov.classList.contains('cinema') ? .78 : .86;
  const D = Math.max(alto * P.folga / 2 / (Math.tan(vf) * util), alto * P.larg * P.folga / 2 / Math.tan(hf));
  const cy = S.piso + alto * (P.sobe[0] + (P.sobe[1] - P.sobe[0]) * k), ly = S.piso + alto * (P.olha[0] + (P.olha[1] - P.olha[0]) * k);
  const pos = S.planoPos || (S.planoPos = new THREE.Vector3()), alvo = S.planoAlvo || (S.planoAlvo = new THREE.Vector3());
  /* alvo de agora (o do lookAt de luta), para misturar sem salto */
  c.getWorldDirection(alvo); const dist = Math.max(6, Math.hypot(tx - c.position.x, tz - c.position.z));
  alvo.multiplyScalar(dist).add(c.position);
  pos.set(tx + C.cam[0] * 2, cy + C.cam[1], tz - D + C.cam[2]);
  c.position.lerp(pos, w);
  alvo.lerp(S.aux.set(tx, ly, tz), w);
  c.lookAt(alvo);
}
/* assinatura nos golpes: devolve o golpe (talvez ajustado) e semeia as marcas extras, que caem depois do principal */
function a3TitaForma(J, e, g, i){
  const C = a3TitaDe(e), S = J.solar; if (!C || !C.golpe || !g || !S) return g;
  const M = A3_TITA_MARCAS[C.golpe], prende = (x, z) => { const dz = z - S.centro, d = Math.hypot(x, dz), m = 10; return d > m ? [x * m / d, S.centro + dz * m / d] : [x, z]; };
  const marca = (x, z, r, atraso, mult) => { const [px, pz] = prende(x, z); a3dPerigo(J, e, px, pz, r, g.prep + atraso, {mult:(g.mult || 1) * mult, forte:false, elemento:C.cor}); };
  if (C.golpe === 'anel' && g.tipo === 'circulo'){   /* Tifão: depois do soco, um anel de fogo em volta: fique no centro já batido */
    for (let k = 0; k < M.n; k++){ const a = k * 2 * Math.PI / M.n; marca(g.x + Math.cos(a) * (g.r + M.folga), g.z + Math.sin(a) * (g.r + M.folga), M.r, M.atraso, M.mult); } }
  else if (C.golpe === 'fenda' && g.tipo === 'circulo'){   /* Encélado: a lava racha o chão em linha, do titã para além do soco */
    const dx = g.x, dz = g.z - S.z, d = Math.hypot(dx, dz) || 1;
    for (let k = 1; k <= M.n; k++) marca(g.x + dx / d * M.passo * k, g.z + dz / d * M.passo * k, M.r, M.atraso * k, M.mult); }
  else if (C.golpe === 'punhos' && g.tipo === 'circulo'){   /* Hecatonquiro: mais dois punhos, um de cada lado, em sequência */
    [-1, 1].forEach((s, k) => marca(g.x + s * M.dist, g.z, g.r * M.rel, M.atraso * (k + 1), M.mult)); }
  else if (C.golpe === 'bote' && g.tipo === 'linha'){   /* Équidna: a varredura é a cauda de serpente, mais estreita, e deixa poças de veneno no rastro */
    g = {...g, larg:g.larg * M.larg};
    for (let k = 1; k <= M.n; k++){ const d = g.comp * k / (M.n + 1); marca(g.x + g.fx * d, g.z + g.fz * d, M.r, M.atraso, M.mult); } }
  else if (C.golpe === 'tentaculo' && g.tipo === 'linha') g = {...g, larg:g.larg * M.larg};   /* Kraken: a varredura é um tentáculo, mais larga */
  return g;
}
/* v1.44 (crítica 1.42: "a arena é a mesma com outra cor"): UM ELEMENTO DE CENÁRIO PRÓPRIO por titã, em volta da arena solar,
   fora do chão de luta (anel de 7,5 a 11 m, dos lados e atrás do titã; a frente da câmera fica livre). Peças simples juntadas
   numa malha só (a3dJuntar, como as colunas) e, onde brilha, uma segunda malha sem luz. No celular (J.leve), menos peças.
   Cronos: a foice cravada e dunas de areia do tempo · Tifão: respiradouros de fogo · Kraken: mar em volta e mastros de naufrágio ·
   Encélado: fendas de lava · Équidna: ninhos com ovos · Hecatonquiro: correntes no chão presas às colunas. Hipérion fica como está. */
const A3_TITA_CENARIO = {r:[7.6, 10.6], fundo:15, pulso:2.2};   /* r: anel em volta (m); fundo: distância das peças atrás do titã */
function a3TitaCenario(J, S, e){
  const C = a3TitaDe(e); if (!C || e.tipo === 'hiperion') return;
  const T = THREE, y0 = S.piso, cz = S.centro, P = [], B = [], leve = !!J.leve, M4 = () => new T.Matrix4();
  const peca = (g, x, y, z, cor, o = {}) => { const m = M4().compose(new T.Vector3(x, y0 + y, z), new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new T.Vector3(...(o.s || [1, 1, 1])));
    (o.brilho ? B : P).push({g, m, cor:new T.Color(cor), plano:!!o.plano}); };
  const volta = (n, a0, a1, r) => Array.from({length:n}, (_, i) => { const a = a0 + (a1 - a0) * (n > 1 ? i / (n - 1) : .5); return [Math.sin(a) * r, cz + Math.cos(a) * r, a]; });
  const [r0, r1] = A3_TITA_CENARIO.r;
  // Posicionar a extremidade do arco no topo do cabo inclinado.
  const foice = (x,y,z,h,ang,r,esp)=>{
    peca(new T.CylinderGeometry(esp*.8,esp,h,8),x,y,z,0x3a2a1c,{rz:ang});
    const a=.28;
    peca(new T.TorusGeometry(r,esp,5,22,2.2),x-h*.5*Math.sin(ang)-r*Math.cos(a),
      y+h*.5*Math.cos(ang)-r*Math.sin(a),z,0xd8c8a0,{rz:a,s:[1,1,.45]});
  };
  if (e.tipo === 'cronos'){   /* a foice gigante cravada à esquerda, lâmina para cima; dunas baixas */
    foice(-8.6,3.6,cz+4.5,9,.32,3.1,.2);
    for (const [x, z] of volta(leve ? 4 : 7, .7, 2.3, r1).map(v => [v[0], v[1]]).concat(volta(leve ? 3 : 5, -2.3, -.7, r1).map(v => [v[0], v[1]])))
      peca(new T.SphereGeometry(1.6, 9, 5), x, -.55, z, 0xb89a62, {s:[1.5, .45, 1.1], plano:true}); }
  else if (e.tipo === 'tifao'){   /* respiradouros: cone de rocha com a boca em brasa */
    for (const [x, z] of volta(leve ? 4 : 6, -2.2, 2.2, r0 + 1.4)){ peca(new T.CylinderGeometry(.55, 1.5, 1.4, 7), x, .7, z, 0x2a1612, {plano:true});
      peca(new T.CylinderGeometry(.5, .5, .06, 10), x, 1.42, z, 0xff5a1a, {brilho:true}); } }
  else if (e.tipo === 'kraken'){   /* mar escuro em volta do chão de luta e mastros quebrados de naus */
    peca(new T.RingGeometry(r1 + .6, r1 + 9, leve ? 32 : 56), 0, -.12, cz, 0x0f4a52, {rx:-Math.PI / 2, brilho:true});
    for (const [x, z, a] of volta(leve ? 3 : 5, -2.5, 2.5, r1 + 2.2)){ const tomba = (a > 0 ? -1 : 1) * .35;
      peca(new T.CylinderGeometry(.14, .22, 7, 6), x, 2.6, z, 0x3b2a1e, {rz:tomba, rx:.15});
      peca(new T.BoxGeometry(3.2, .12, .12), x - tomba * 3.5, 4.6, z, 0x3b2a1e, {rz:tomba});
      peca(new T.PlaneGeometry(2.6, 2), x - tomba * 3, 3.4, z, 0x8a7d66, {rz:tomba, ry:.4}); } }
  else if (e.tipo === 'encelado'){   /* fendas de lava em zigue-zague no chão, rente às bordas */
    for (const [x, z, a] of volta(leve ? 4 : 7, -2.4, 2.4, r0 + .6)) for (let k = 0; k < 3; k++){
      const ang = a + Math.PI / 2 + (k % 2 ? .5 : -.5), d = (k - 1) * 1.3;
      peca(new T.BoxGeometry(.22, .04, 1.5), x + Math.sin(a) * d, .02, z + Math.cos(a) * d, 0xff6a1a, {ry:ang, brilho:true}); } }
  else if (e.tipo === 'equidna'){   /* ninhos de galhos com ovos claros */
    for (const [x, z] of volta(leve ? 2 : 4, -2.1, 2.1, r0 + 1.6)){ peca(new T.TorusGeometry(1.25, .42, 5, 12), x, .3, z, 0x3d2c22, {rx:Math.PI / 2, plano:true});
      for (let k = 0; k < 3; k++){ const a = k * 2.1; peca(new T.SphereGeometry(.42, 9, 7), x + Math.cos(a) * .45, .55, z + Math.sin(a) * .45, 0xd8cdb8, {s:[1, 1.35, 1]}); } } }
  else if (e.tipo === 'hecatonquiro'){   /* correntes grossas no chão, das colunas para dentro */
    for (const [x, z, a] of volta(leve ? 4 : 6, -2.2, 2.2, r1)){ const n = leve ? 5 : 8;
      for (let k = 0; k < n; k++){ const d = r1 - k * .62, px = Math.sin(a) * d, pz = cz + Math.cos(a) * d;
        peca(new T.TorusGeometry(.34, .09, 4, 10), px, .12, pz, 0x4a4650, {ry:a, rx:k % 2 ? Math.PI / 2 : 0, s:[1, 1.5, 1]}); } } }
  /* ao fundo, dos dois lados da cabeça do titã: é o que o retrato enxerga na luta (o anel em volta só aparece na paisagem) */
  const fundo = [[-1, .44], [-1, .27], [1, .3], [1, .47]].map(([l, a]) => [l, Math.sin(a) * l * A3_TITA_CENARIO.fundo, cz + Math.cos(a) * A3_TITA_CENARIO.fundo]);
  if (e.tipo === 'cronos'){   /* a foice inteira, enorme, cravada atrás à esquerda; à direita, areia escorrendo do céu */
    foice(fundo[0][1],6,fundo[0][2],22,.22,6.5,.45);
    for (const k of [2, 3]) peca(new T.CylinderGeometry(.35, .6, 26, 6, 1, true), fundo[k][1], 8, fundo[k][2], 0xc9a26a, {brilho:true}); }
  else if (e.tipo === 'tifao'){   /* agulhas de rocha vulcânica com a boca em brasa */
    for (const [l, x, z] of fundo){ const h = 9 + Math.abs(x) * .6; peca(new T.CylinderGeometry(.7, 2.4, h, 7), x, h / 2 - 3, z, 0x24120e, {plano:true});
      peca(new T.CylinderGeometry(.66, .66, .1, 10), x, h - 2.95, z, 0xff5a1a, {brilho:true}); } }
  else if (e.tipo === 'kraken'){   /* mastros de naus engolidas subindo do abismo */
    for (const [l, x, z] of fundo){ const t = -l * .28;
      peca(new T.CylinderGeometry(.25, .4, 18, 6), x, 4, z, 0x3b2a1e, {rz:t});
      peca(new T.BoxGeometry(5.5, .22, .22), x - t * 7, 9, z, 0x3b2a1e, {rz:t});
      peca(new T.PlaneGeometry(4.6, 3.6), x - t * 6, 7, z - .2, 0x8a7d66, {rz:t, ry:.25 * l}); } }
  else if (e.tipo === 'encelado'){   /* rochedos do Etna rachados de lava */
    for (const [l, x, z] of fundo){ const h = 7 + Math.abs(x) * .5; peca(new T.DodecahedronGeometry(2.6, 0), x, h * .35 - 2, z, 0x2a1d1a, {s:[1, h / 4, 1], plano:true});
      for (let k = 0; k < 3; k++) peca(new T.BoxGeometry(.16, h * .55, .16), x + (k - 1) * .9, h * .35 - 2 + (k % 2) * .8, z - 2.2, 0xff6a1a, {rz:(k - 1) * .35, brilho:true}); } }
  else if (e.tipo === 'equidna'){   /* ninhos grandes sobre pedras, com ovos claros */
    for (const k of [0, 3]){ const [, x, z] = fundo[k]; peca(new T.CylinderGeometry(2.2, 1.2, 9, 7), x, -2.5, z, 0x2a2228, {plano:true});
      peca(new T.TorusGeometry(2.1, .7, 5, 14), x, 2.2, z, 0x3d2c22, {rx:Math.PI / 2, plano:true});
      for (let j = 0; j < 4; j++){ const a = j * 1.57; peca(new T.SphereGeometry(.8, 10, 8), x + Math.cos(a) * .8, 2.9, z + Math.sin(a) * .8, 0xd8cdb8, {s:[1, 1.35, 1]}); } } }
  else if (e.tipo === 'hecatonquiro'){   /* correntes gigantes descendo do céu até o abismo */
    for (const k of [0, 3]){ const [l, x, z] = fundo[k], n = leve ? 10 : 16;
      for (let j = 0; j < n; j++){ const q = j / (n - 1); peca(new T.TorusGeometry(.75, .2, 4, 10), x + l * 4 * (1 - q), 20 - q * 24, z + 2 * (1 - q), 0x4a4650, {rz:l * .2, ry:j % 2 ? Math.PI / 2 : 0, s:[1, 1.6, 1]}); } } }
  const g = [];
  if (P.length){ const m = new T.Mesh(a3dJuntar(T, P), new T.MeshPhongMaterial({vertexColors:true})); J.cena.add(m); g.push(m); }
  if (B.length){ const m = new T.Mesh(a3dJuntar(T, B), new T.MeshBasicMaterial({vertexColors:true, transparent:e.tipo === 'kraken', opacity:e.tipo === 'kraken' ? .85 : 1, side:T.DoubleSide})); J.cena.add(m); g.push(m); S.cenarioBrilho = m; }
  S.cenario = g;
}
