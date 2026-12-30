/* FOGO — obsidiana sobre magma: aparência, atuação e arena (caldeira de um vulcão). */
Elementais.ESTILOS.fogo = {
  luz:{sol:[-.42, .72, .56], solCor:[1.75, 1.35, 1.15], ladoA:[.92, .22, -.42], corA:[2.5, .78, .15], ladoB:[-.9, .35, -.42], corB:[.42, .50, 1.25], ceu:[.055, .030, .030], chao:[.26, .055, .012], nucCor:[2.5, .72, .11]},
  nucQueda:.42, lasca:{cor:[.035, .03, .032], fogo:[3.2, .95, .16], peso:-3.4},
  frag:`
    vec3 brasa(float h){ return vec3(1.5, .16, .012) * smoothstep(.02, .55, h) + vec3(1.9, .62, .05) * smoothstep(.38, .95, h) * 1.25 + vec3(2.0, 1.55, .7) * smoothstep(.9, 1.55, h) * 1.5; }
    void superficie(inout Sup s, vec3 p, vec3 w, vec4 o, float solta, vec3 V, float pancada){
      vec4 a = tri(p * .9, w), b = tri(p * 3.7 + 7., w); float chifre = step(1.5, vM) * step(vM, 2.5), puro = step(2.5, vM), morto = smoothstep(.0, .55, morte * 1.25 - .3 * a.r);
      float corre = tri(p * vec3(.75) + vec3(0., -t * .035, t * .012), w).r, fino = b.r;
      /* obsidiana: preta e vítrea nas faces, quina gasta mais clara, cinza assentada no que olha para cima */
      vec3 pedra = mix(vec3(.012, .011, .014), vec3(.040, .033, .034), a.b * .6 + .4 * b.r); pedra = mix(pedra, vec3(.105, .080, .070), smoothstep(.62, .95, o.g) * .45);
      s.asp = mix(.26, .62, smoothstep(.30, .70, a.r * .55 + b.a * .45)); s.f0 = .045;
      float cinza = smoothstep(.45, .95, s.N.y + (a.r - .5) * .9) * smoothstep(.5, .8, b.r + .15); pedra = mix(pedra, vec3(.080, .068, .066), cinza * .5); s.asp = mix(s.asp, .85, cinza * .8);
      pedra = mix(pedra, vec3(.030, .020, .018) + vec3(.09, .05, .03) * smoothstep(.4, .8, o.g), chifre); s.asp = mix(s.asp, .22, chifre * .8);
      s.N = normalize(s.N + (vec3(b.r, b.b, b.a) - .5) * .34 * (1. - o.b));
      /* magma nas fendas: corre, pulsa com o núcleo e abre com o dano */
      float perto = 1. / (1. + distance(vL, vec3(0., 1.12, .5)) * .8), pul = .82 + .22 * sin(t * 2.4 - distance(p, vec3(0., 1.1, .5)) * 4.2);
      float rach = min(trinca(a, b, clamp(fase * .5 + furia * .25, 0., 1.)), 1.) * (1. - chifre);
      float m = max(smoothstep(.30, .95, o.b), rach * .8); float h = m * (.14 + .80 * corre + .22 * fino) * pul * (.62 + .62 * perto + fase * .09 + furia * .14) + m * pancada * .9; h *= mix(1., o.r + .55, .5); float bord = max(dot(s.N, V), 0.); h = mix(h, (.62 + .95 * smoothstep(.35, .75, tri(p * 2.2 + t * .09, w).r)) * (.55 + .75 * bord) * nucleo, puro); h *= 1. - morto * (1. - puro * (1. - smoothstep(.55, .85, morte)));
      if (chifre > .5 && fase > 1.2){ float cq = p.y - 2.62 + (a.r - .5) * .5 + (b.b - .5) * .16; if (p.x > .3 && cq > 0. && p.z < .9) discard; h = max(h, smoothstep(-.10, .0, cq) * step(.3, p.x)); }   /* fase 3: um chifre partido, com o corte em brasa */
      pedra = mix(pedra, vec3(.02, .008, .004), smoothstep(.2, .7, o.b)); s.asp = mix(s.asp, .85, smoothstep(.15, .5, o.b));
      pedra = mix(pedra, vec3(.17, .16, .155) * (.55 + .6 * b.r), morto * .8);
      s.cor = pedra; s.emi = brasa(h * 1.18); s.emi += vec3(1.5, .27, .03) * (solta * solta * .20 + solta * .015) * (.6 + .5 * corre) * pul * (1. - morto) * (1. + fase * .35 + furia * .3);   /* calor que vaza para as placas */
      s.emi += vec3(1.7, .26, .03) * smoothstep(1.0, -.25, vL.y) * (.012 + .07 * o.r * max(-s.N.y * .5 + .5, 0.)) * (1. - morto * .7);   /* clarão do lago por baixo */
    }`,
  chamas:[
    /* juba, ombros-vulcão e costas em fogo */
    {itens:leve => { const l = [], r = (a, b) => a + Math.random() * (b - a), n = leve ? .55 : 1, faz = (q, f) => { for (let i = 0; i < Math.ceil(q * n); i++) l.push(f(i / q)); };
        faz(14, k => ({o:'cabeca', p:[(k - .44) * .56, 2.02 + r(-.04, .06), r(-.05, .12)], l:r(.46, .70), a:r(.8, 1.45), g:(k - .5) * -52, q:0}));
        faz(12, k => ({o:'peito', p:[(k - .44) * 1.7, 1.80 - Math.abs(k - .5) * .2, r(-.42, -.3)], l:r(.55, .9), a:r(.95, 1.65), g:(k - .5) * -34, q:0}));
        for (const s of [1, -1]) faz(6, k => ({o:s > 0 ? 'ombroE' : 'ombroD', p:[s * (1.38 + r(-.09, .11)), 1.98 + r(-.03, .04), -.04 + r(-.08, .10)], l:r(.36, .58), a:r(.75, 1.25), g:-s * r(4, 26), q:0}));
        for (const s of [1, -1]) faz(2, () => ({o:s > 0 ? 'antebE' : 'antebD', p:[s * 2.05, .66, r(-.2, .1)], l:.34, a:.5, g:-s * 20, q:.5}));
        faz(2, k => ({o:'mandibula', p:[(k - .25) * .2, 1.44, .62], l:.26, a:.34, g:0, q:1})); return l; },
     frag:`void main(){ vec2 u = vUv; float x = u.x - .5, s = vJ.z * 17., ve = t * (.62 + vJ.z * .35); vec4 n = R2(vec2(u.x * .42 + s, u.y * .40 - ve)), m = R2(vec2(u.x * 1.1 - s, u.y * .95 - ve * 1.7));
        x += (n.r - .5) * .50 * u.y + (m.r - .5) * .14 * u.y; float larg = .32 * pow(max(1. - u.y, 0.), .72) * smoothstep(-.10, .20, u.y); float d = 1. - abs(x) / max(larg, .001); float corpo = d + (n.b - .52) * 1.5 * u.y + (m.r - .5) * .9 - u.y * .40;
        float f = smoothstep(0., .62, corpo) * smoothstep(0., .06, u.y) * smoothstep(1., .8, u.y); float q = f * (1.15 - u.y * .72) * (.55 + vF * .75) * (1. - vQ * .35);
        vec3 c = vec3(1.7, .15, .010) * smoothstep(.02, .50, q) + vec3(1.35, .56, .05) * smoothstep(.36, .85, q) * 1.3 + vec3(1.2, .95, .42) * smoothstep(.84, 1.25, q) * 1.3; float a = smoothstep(.0, .5, q) * .55; gl_FragColor = vec4(c * smoothstep(.0, .25, q) * vF * exibe * .72, a * min(vF * 1.6, 1.)); }`}],
  /* corpo parado: respira como fole, mandíbula entreaberta, dedos inquietos */
  poses:{
    base:{torso:[6, 0, 0, 0, .02, 0], peito:[8, 0, 0], cabeca:[-6, 0, 0], mandibula:[7, 0, 0], bracoE:[-10, 0, 36], antebE:[-128, 22, 16], maoE:[-22, 0, 0], ded1E:[12, 0, 0], ded2E:[-24, 0, 0], bracoD:[-34, 0, -22], antebD:[-32, 0, 22], maoD:[16, 0, 0], ded1D:[-20, 0, 0], ded2D:[-30, 0, 0]},
    ergue:{torso:[-12, -10, 0, 0, .10, 0], peito:[-16, -16, 4], cabeca:[14, 14, 0], mandibula:[16, 0, 0], ombroD:[0, 0, -10], bracoD:[-128, 0, -8], antebD:[34, 0, 0], ded1D:[-26, 0, 0], ded2D:[-30, 0, 0], bracoE:[14, 0, 10]},
    esmaga:{torso:[26, 12, 0, 0, -.06, .30], peito:[24, 18, -4], cabeca:[-34, -10, 0], mandibula:[22, 0, 0], ombroD:[8, 0, 6], bracoD:[-46, 16, 44], antebD:[74, 0, -8], ded1D:[-30, 0, 0], ded2D:[-34, 0, 0], bracoE:[10, 0, 22]},
    recolheE:{torso:[-6, 16, 0, 0, .04, 0], peito:[-10, 24, 0], cabeca:[8, -18, 0], mandibula:[12, 0, 0], bracoE:[36, 0, 34], antebE:[-42, 0, 0], ded1E:[-40, 0, 0], ded2E:[-40, 0, 0]},
    varreE:{torso:[14, -20, 0, 0, 0, .22], peito:[16, -30, 0], cabeca:[-18, 22, 0], mandibula:[24, 0, 0], bracoE:[-46, -20, -30], antebE:[28, 0, 0], ded1E:[10, 0, 0], ded2E:[14, 0, 0]},
    abre:{torso:[-16, 0, 0, 0, .16, -.05], peito:[-24, 0, 0], cabeca:[22, 0, 0], mandibula:[10, 0, 0], bracoE:[-26, 0, 74], antebE:[-34, 0, 0], bracoD:[-34, 0, -52], antebD:[10, 0, 0], ded1E:[20, 0, 0], ded1D:[34, 0, 0], ded2D:[30, 0, 0]},
    erupta:{torso:[20, 0, 0, 0, -.05, .24], peito:[22, 0, 0], cabeca:[-38, 0, 0], mandibula:[30, 0, 0], bracoE:[-44, 0, 6], antebE:[52, 0, 0], bracoD:[-52, 0, 26], antebD:[92, 0, 0], ded1D:[20, 0, 0], ded2D:[10, 0, 0]},
    urro:{torso:[-8, 0, 0, 0, .1, 0], peito:[-14, 0, 0], cabeca:[-2, 0, 0], mandibula:[30, 0, 0], bracoE:[-10, 0, 40], bracoD:[-10, 0, -22], ded1E:[16, 0, 0], ded1D:[30, 0, 0]},
    encolhe:{torso:[34, 0, 0, 0, -.5, .1], peito:[30, 0, 0], cabeca:[10, 0, 0], bracoE:[20, 0, -14], antebE:[30, 0, 0], bracoD:[14, 0, 30], antebD:[60, 0, 0]},
    tomba:{torso:[4, 6, -7, 0, -.34, .10], peito:[4, 0, -8], cabeca:[36, 0, 12], mandibula:[14, 0, 0], bracoE:[24, 0, -20], antebE:[70, 0, 0], bracoD:[10, 0, 6], antebD:[14, 0, 0]}},
  golpes:{
    golpe:[[[.52, 'ergue', 'sai'], [.72, 'ergue'], [1, 'esmaga', 'entra'], ['+260', 'esmaga'], ['+1050', {}]], [[.5, 'recolheE', 'sai'], [.7, 'recolheE'], [1, 'varreE', 'entra'], ['+200', 'varreE'], ['+950', {}]]],
    especial:[[.45, 'abre', 'sai'], [.8, 'abre'], [1, 'erupta', 'entra'], ['+520', 'erupta'], ['+1500', {}]],
    surgir:[[.01, 'encolhe'], [.45, 'encolhe'], [1, 'urro', 'sai'], ['+500', 'urro'], ['+1200', {}]], morrer:[[.35, 'urro', 'sai'], [1, 'tomba', 'entra'], ['+400', 'tomba']]},
  gestos:{erupcao:[[.5, 'abre', 'sai'], [1, 'urro', 'entra'], ['+300', 'urro'], ['+900', {}]], furia:[[1, 'urro', 'sai'], ['+500', 'urro'], ['+1000', {}]], muda:[[.5, 'encolhe', 'sai'], [1, 'urro', 'entra'], ['+400', 'urro'], ['+1000', {}]]},
  repouso(soma, T, e){ soma(this.poses.base, 1); const r = Math.sin(T * 1.55), k = e.k, v = 1 + e.fase * .25 + e.furia * .6; soma({torso:[r * 1.2, Math.sin(T * .5) * 2, 0, 0, r * .014, 0], peito:[-r * 2.6, 0, Math.sin(T * .62) * 1.2], cabeca:[r * 1.6, 0, Math.sin(T * .44) * 2], mandibula:[3 + r * 3, 0, 0], ombroE:[0, 0, r * 2], ombroD:[0, 0, -r * 2], bracoE:[r * 1.6, 0, r * 1.4], antebE:[Math.sin(T * 1.1) * 3 * v, 0, 0], bracoD:[-r * 1.4, 0, -r * 1.6], antebD:[Math.sin(T * .9 + 1) * 3 * v, 0, 0], ded1E:[Math.sin(T * 1.9) * 7, 0, 0], ded2E:[Math.sin(T * 1.9 - .5) * 9, 0, 0], ded1D:[Math.sin(T * 1.3) * 4, 0, 0]}, k); },
  olhar:{cabeca:.8, peito:.22}, frente:.45, afunda:1.9, perde:[['costas'], []], morte:'desmorona',
  impacto(e, tipo, estouro){ const V = e.uniformes.nucLoc.value.constructor; if (tipo === 'especial'){ for (let i = 0; i < 5; i++) estouro(new V((i - 2) * .9, .1, 1.1), new V((i - 2) * .2, 1.5, .5), 1, null, {lascas:9, faiscas:24, espalha:.4}); } else if (tipo !== 'rugido') estouro(new V(0, .3, 1.5), new V(0, 1, .4), .9, null, {lascas:14, faiscas:34, espalha:.6}); },
  aoGesto(e, nome, estouro){ const V = e.uniformes.nucLoc.value.constructor; if (nome === 'erupcao') for (const s of [1, -1]) estouro(new V(s * 1.45, 2.1, 0), new V(s * .25, 1.9, .3), 1.2, null, {lascas:14, faiscas:44, espalha:.25}); },
  arena:{
    criatura:{pos:[0, -.75, -6.0], esc:2.7}, nivel:-1.0, nevoa:[.11, .023, .012], ladrilho:{cel:4, borda:.10, fenda:.055, rug:.30, inclina:.5, forca:8, semente:3}, ladrEsc:.15, relevo:1.5, raios:true,
    comum:`vec3 brasaA(float h){ return vec3(1.5, .16, .012) * smoothstep(.02, .55, h) + vec3(1.9, .62, .05) * smoothstep(.38, .95, h) * 1.25 + vec3(2.0, 1.55, .7) * smoothstep(.9, 1.55, h) * 1.4; }`,
    /* céu de cinza iluminado por baixo, com relâmpago */
    ceu:`vec3 ceuEl(vec3 d){ float y = max(d.y, 0.); vec2 q = d.xz / (y + .20) * .085; vec2 v = vec2(t * .0028, -t * .004); vec4 a0 = R2(q + v), b0 = R2(q * 2.6 + vec2(a0.r * .22, 0.) - v), c0 = R2(q * 6.5 + b0.r * .1); float b = b0.r, n = a0.r * .48 + b0.b * .34 + c0.b * .18, n2 = R2(q * 1.10 + v).r * .48 + R2(q * 2.72 + vec2(a0.r * .22, .01) - v).b * .34 + c0.b * .18; float nuv = smoothstep(.40, .60, n), borda = clamp((n2 - n) * 7. + .30, 0., 1.), fundo = exp(-y * 9.);
      vec3 c = mix(vec3(.030, .008, .008) + vec3(.40, .075, .014) * fundo, vec3(.012, .010, .017), nuv); c += vec3(.85, .17, .03) * borda * nuv * (.07 + .85 * exp(-y * 4.2)) * (1. + fase * .5); c += vec3(1.5, .36, .06) * fundo * (.22 + .4 * (1. - nuv)); float cone = exp(-pow((d.x - .30) * 5., 2.)) * exp(-y * 3.) + exp(-pow((d.x + .36) * 6., 2.)) * exp(-y * 4.); c += vec3(1.1, .26, .045) * cone * exp(-y * 4.) * (.3 + .7 * b);
      c += vec3(.9, .62, 1.) * raio * smoothstep(.35, .75, n) * exp(-pow((d.x + .22) * 3., 2.)) * .8; return c; }`,
    pedra:`vec3 pedraEl(vec3 p, vec3 N, vec3 V, float h, float longe){ vec3 w = abs(N); w /= w.x + w.y + w.z; vec4 a = tri(p * .11, w), b = tri(p * .47, w); N = normalize(N + (vec3(b.r, b.b, b.a) - .5) * 1.25 + (vec3(a.b, a.r, a.a) - .5) * .5); vec3 c = mix(vec3(.012, .010, .012), vec3(.080, .056, .050), a.b * .6 + b.r * .4);
      vec3 l = c * (solCor * max(dot(N, solDir), 0.) * .8 + vec3(1.5, .30, .055) * (max(-N.y * .55 + .3, 0.) * 1.5 + max(N.z, 0.) * .12) + corB * max(dot(N, ladoB), 0.) * 1.1 + ceu * 1.5) * mix(.35, 1., b.b); l += corA * .030 * pow(1. - max(dot(N, V), 0.), 3.); l += c * raio * vec3(1., .8, 1.4) * 1.2;
      vec2 r = vec2((p.x + p.z * .6) * .055, p.y * .012 + t * .006); float rio = R2(r).b * .65 + R2(r * vec2(2.6, 1.7)).r * .35, fio = smoothstep(.66 - fase * .03, .78, rio) * smoothstep(1.02, .72, h) * smoothstep(.04, .28, longe); l += brasaA(fio * (.55 + .75 * R2(vec2(p.x * .3, p.y * .16 + t * .12)).r)) * .9; l += vec3(1.4, .25, .03) * smoothstep(1.6, -1.2, p.y) * (.02 + .10 * (1. - N.y)); return l; }`,
    onda:`float onda(vec2 p){ return sin(p.x * .7 + t * .6) * .05 + sin(p.y * .9 - t * .5) * .05; }`,
    /* lago de lava: crosta escura que racha e corre */
    liquido:`vec4 liquidoEl(vec3 p, vec3 V){ vec2 q = p.xz * .085; float d0 = distance(p.xz, corpo.xz); vec2 f = vec2(t * .008, t * .014) + normalize(p.xz - corpo.xz + .01) * -t * .004; float a = R2(q + f).r, b = R2(q * 2.3 - f * 1.4 + a * .22).b, c = R2(q * 6. + f * 2.).r; float crosta = smoothstep(.34, .72, a * .62 + b * .50 - .06 + (c - .5) * .22); float calor = exp(-d0 * .20) * 1.0 + smoothstep(-16., -52., p.z) * .55; float h = (1. - crosta) * (.50 + .45 * c) + calor * .42 * (.30 + 1.0 * c) * (1.15 - crosta * .7) + fase * .08; h *= 1. - morte * .5;
      vec3 k = brasaA(h * 1.05) * .78 + vec3(.02, .012, .012) * crosta; return vec4(mix(k, nevoaCor * 1.5, smoothstep(-18., -72., p.z) * .75), 1.); }`,
    /* platô de basalto rachado: brilha com a pancada */
    chao:`vec3 chaoEl(vec3 p, vec3 N, vec3 V, vec4 l, float anel, float racha){ vec4 a = R2(p.xz * .09), b = R2(p.xz * .47); vec3 c = mix(vec3(.022, .018, .020), vec3(.105, .080, .072), l.b * .55 + b.r * .45); c = mix(c, vec3(.13, .115, .11), smoothstep(.55, .8, a.r) * .5); N = normalize(N + (vec3(b.r, 0., b.b) - vec3(.5, 0., .5)) * .5); float ao = mix(.35, 1., smoothstep(.0, .55, l.b));
      vec3 dn = nucPos - p; float dd = dot(dn, dn); dn /= sqrt(dd); vec3 k = c * (solCor * max(dot(N, solDir), 0.) * .40 + nucCor * nucleo * max(dot(N, dn), 0.) * 9. / (8. + dd) + vec3(1.3, .28, .05) * smoothstep(3., -3.5, p.z) * .55 + ceu * 1.3) * ao; k += (nucCor * nucleo * ggx(N, V, dn, .5, .04) * 2. / (6. + dd) + corA * ggx(N, V, normalize(vec3(0., .12, -1.)), .38, .05) * .16) * ao;
      float beira = smoothstep(.2, -3.2, p.z), f = l.a * (beira * (.55 + .5 * a.b) + fase * .22 * smoothstep(.35, .7, a.r) + racha * 1.3); k += brasaA(f * (.55 + .7 * R2(p.xz * .3 + t * .02).r)); k += vec3(2.2, .55, .08) * anel * (.25 + l.a); return k; }`,
    /* paredões da caldeira: abertos no meio, altos nas laterais */
    serras:[{z:-64, y:-3, larg:190, alt:20, nevoa:.62, semente:4, quebra:5, rel:3, perfil:(x, vn) => 7 + 17 * Math.exp(-Math.pow((x + 26) / 13, 2)) + 21 * Math.exp(-Math.pow((x - 31) / 15, 2)) + vn(x * .09, 2) * 6},
      {z:-34, y:-3, larg:120, alt:14, nevoa:.30, semente:8, quebra:3.2, rel:2.2, perfil:(x, vn) => Math.max(1.2, (Math.abs(x) - 9) * .95) * (.7 + .5 * vn(x * .16, 7))},
      {z:-15, y:-3, larg:70, alt:10, nevoa:.05, semente:2, quebra:2.2, rel:1.4, perfil:(x, vn) => Math.max(.4, (Math.abs(x) - 9.5) * 1.25) * (.7 + .55 * vn(x * .3, 3))}],
    rochaAlta:1.5,
    particulas:[
      {n:150, centro:[0, -.8, -4], caixa:[26, 1, 14], vel:[.35, 1.15, .1], vida:7, vai:.5, tam:[.02, .07], estica:1, frag:`float d = length(vU) * 2.; float p = .55 + .45 * sin(t * (6. + vS.x * 14.) + vS.y * 30.); gl_FragColor = vec4(vec3(2.6, .72, .10) * (smoothstep(1., 0., d) * .5 + smoothstep(.45, 0., d) * 2.2) * p * vida, 0.);`},
      {n:12, centro:[0, .4, -13], caixa:[44, 2, 5], vel:[.25, .42, 0], vida:14, vai:.6, tam:[5, 9], cresce:.7, giro:.12, ordem:-1, frag:`float d = length(vU) * 2., n = R2(vU * .45 + vS.xy + t * .01).r; float a = smoothstep(1., .15, d + (n - .5) * 1.3) * .34 * vida; vec3 c = mix(vec3(.020, .010, .012), vec3(.30, .058, .014), smoothstep(-.05, -.5, vU.y) * .8); gl_FragColor = vec4(c * a, a);`},
      {n:7, centro:[0, -.6, -2.6], caixa:[26, .5, 1.4], vel:[.3, .22, 0], vida:9, vai:.4, tam:[2.2, 4.2], cresce:.6, giro:.16, ordem:6, frag:`float d = length(vU) * 2., n = R2(vU * .5 + vS.xy + t * .015).r; float a = smoothstep(1., .1, d + (n - .5) * 1.4) * .22 * vida; gl_FragColor = vec4(mix(vec3(.045, .018, .016), vec3(.42, .09, .022), smoothstep(.1, -.5, vU.y)) * a, a);`},
      {n:40, centro:[0, 7, 0], caixa:[24, 6, 14], vel:[.25, -.55, .1], vida:12, vai:.5, tam:[.02, .05], giro:2, frag:`float d = length(vU) * 2.; float a = smoothstep(1., .4, d) * vida * .7; gl_FragColor = vec4(vec3(.10, .085, .08) * a, a);`}],
    revela:{expo:1.0, brilho:.34, sat:1.06, contraste:1.06, vinheta:.55, miragem:.006, sombraCor:[.006, .001, .004]}
  }
};
