/* =========================================================
   PASSADA (v1.50) — andar, correr e respirar com juntas de verdade (pedido do dono: "movimento fluido, nada travado").
   Antes: o joelho dobrava 30–50° na corrida (a mola comia metade do ciclo) e vários corpos nasciam com a perna torta,
   então cada herói corria de um jeito quebrado. Agora:
   · as chaves abaixo são ângulos do CORPO (coxa, joelho, tornozelo) num ciclo; cada herói desconta a pose em que nasceu;
   · braço livre balança com o cotovelo dobrado; braço com arma balança menos, mas nunca fica duro;
   · o quadril sobe e desce até o pé de apoio encostar no chão (apoio calculado, sem pé flutuando nem afundado).
   Convenção dos ossos: hades-anim.js (x < 0 leva perna e braço para a frente). Só imagem: não muda velocidade nem dano.
   ========================================================= */
const PASSADA = {
  /* instante do ciclo (0 = o pé toca o chão): [instante, coxa à frente °, joelho °, ponta do pé para cima °] */
  corre:[[0, 34, 20, 8], [.10, 24, 42, 2], [.24, 2, 26, 0], [.36, -17, 16, -30], [.47, -13, 62, -42], [.60, 18, 104, -22], [.72, 47, 98, -4], [.84, 54, 58, 8], [.93, 44, 24, 12]],
  anda:[[0, 24, 6, 14], [.12, 18, 18, 0], [.32, 2, 7, 0], [.50, -14, 10, -8], [.62, -10, 42, -26], [.74, 14, 60, -8], [.86, 28, 30, 8], [.94, 27, 9, 14]],
  /* parado: peso numa perna, a outra solta; E = esquerda */
  pe:{E:[9, 14], D:[-5, 9]}, abre:.075,
  braco:{corre:36, anda:18, cotovelo:82, cotoveloAnda:28, arma:.42, cotoveloArma:34},
  /* saia longa e manto: passada mais curta para o pano não esticar entre as pernas */
  pano:{theron:.66, chloris:.6, erebos:.62, nyxara:.7, panaceia:.62, aurelios:.8, nikias:.8, helion:.78, leandros:.86, eudora:.7, ianthe:.65},
  salto:.05,        /* m que o corpo sobe no meio da corrida, com os dois pés no ar */
  mola:4.6,         /* pernas e braços seguem o ciclo de perto (a mola comum atrasava e encolhia a passada) */
};
const PASSADA_CICLO = new Set(['coxaE', 'coxaD', 'canelaE', 'canelaD', 'peE', 'peD', 'bracoE', 'bracoD', 'antebracoE', 'antebracoD', 'raiz', 'coluna', 'peito']);
const PS_RAD = Math.PI / 180;
/* curva fechada que passa pelas chaves sem quina (Catmull-Rom periódica) */
function passadaCurva(K, fase, c){
  const n = K.length, T = j => K[((j % n) + n) % n][0] + Math.floor(j / n), Y = j => K[((j % n) + n) % n][c]; let i = n - 1; while (i > 0 && K[i][0] > fase) i--;
  const t0 = T(i), dt = T(i + 1) - t0, u = (fase - t0) / dt, u2 = u * u, u3 = u2 * u;
  const m0 = (Y(i + 1) - Y(i - 1)) / (T(i + 1) - T(i - 1)) * dt, m1 = (Y(i + 2) - Y(i)) / (T(i + 2) - t0) * dt;
  return (2 * u3 - 3 * u2 + 1) * Y(i) + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * Y(i + 1) + (u3 - u2) * m1;
}
/* como cada corpo nasceu: ângulos de repouso das pernas e braços (graus) e altura do pé */
function passadaBase(R){
  if (R.passada) return R.passada; if (!R.por || !R.por.raiz) return R.passada = {ok:false}; const p = R.por, B = R.passada = {ok:true}, v = n => p[n] && p[n].position;
  for (const l of ['E', 'D']){
    const k = v('canela' + l), q = v('pe' + l), a = v('antebraco' + l), m = v('mao' + l); if (!k || !q || !a || !m){ B.ok = false; return B; }
    const g = u => Math.atan2(u.z, -u.y) / PS_RAD, lado = u => Math.atan2(u.x, -u.y);
    B[l] = {coxa:g(k), joelho:g(k) - g(q), abre:lado(k), abreC:lado(q), braco:g(a), cot:Math.acos(Math.max(-1, Math.min(1, a.dot(m) / (a.length() * m.length())))) / PS_RAD, frente:g(m) - g(a)};
  }
  B.y0 = p.raiz.position.y; B.pe0 = Math.min(passadaPeY(R, 'E', true), passadaPeY(R, 'D', true));
  const tem = l => { let ok = false; p['mao' + l].traverse(o => { if (/^(arma|espada|escudo)/.test(o.name)) ok = true; }); p['antebraco' + l].children.forEach(o => { if (/^escudo/.test(o.name)) ok = true; }); return ok; };
  B.E.arma = tem('E'); B.D.arma = tem('D');
  return B;
}
/* altura do tornozelo em relação à raiz do esqueleto, com a pose atual */
function passadaPeY(R, l, repouso){
  const p = R.por, X = R.passadaX || (R.passadaX = {a:new THREE.Vector3(), q:new THREE.Quaternion()});
  const c = p['coxa' + l], k = p['canela' + l], t = p['pe' + l]; X.a.copy(t.position);
  if (repouso) return p.raiz.position.y + c.position.y + k.position.y + t.position.y;
  X.a.applyQuaternion(k.quaternion).add(k.position).applyQuaternion(c.quaternion).add(c.position);
  for (let o = c.parent; o && o !== p.raiz; o = o.parent) X.a.applyQuaternion(o.quaternion).add(o.position);
  return X.a.applyQuaternion(p.raiz.quaternion).y + p.raiz.position.y;
}
/* soma a pose de pé/andar/correr aos alvos; devolve true quando assumiu pernas e braços */
function passadaAlvo(add, R, s, t){
  const B = passadaBase(R); if (!B.ok) return false;
  const v = Math.min(1, s.vel || 0), C = PASSADA, mov = HA_SUAVE(.04, .3, v), cor = HA_SUAVE(.38, .85, v), gd = Math.min(1, s.guarda || 0) * (1 - mov), pano = C.pano[s.quem] || 1;
  const ciclo = ((R.fase / (Math.PI * 2)) % 1 + 1) % 1, calmo = (1 - mov) * (1 - gd), pes = Math.sin(t * .62), resp = Math.sin(t * 1.7);
  const mix = (a, b, k) => a + (b - a) * k;
  for (const l of ['E', 'D']){
    const lado = l === 'E' ? 1 : -1, fs = (ciclo + (l === 'D' ? .5 : 0)) % 1, b = B[l];
    const val = c => mix(passadaCurva(C.anda, fs, c), passadaCurva(C.corre, fs, c), cor);
    /* parado: o peso passa de uma perna à outra; na guarda, base larga e joelho macio */
    const solta = Math.max(0, pes * lado), H0 = C.pe[l][0] * (1 - .2 * gd) + 6 * solta * calmo + 5 * gd * lado, K0 = C.pe[l][1] + 12 * solta * calmo + 3 * resp * calmo + 9 * gd;
    const H = mix(H0, val(1) * mix(1, pano, .8), mov), K = mix(K0, val(2) * pano, mov), F = mix(H0 - K0, val(3), mov);   /* parado, a sola fica no chão */
    const ac = (b.coxa - H) * PS_RAD, ak = (K - b.joelho) * PS_RAD;
    add('coxa' + l, ac, 0, (lado * C.abre * (1 - .5 * mov) - b.abre) * .85);
    add('canela' + l, ak, 0, (b.abre - b.abreC) * .6);
    add('pe' + l, mov > .5 ? -F * PS_RAD - ac - ak : -(ac + ak) - F * PS_RAD * mov);
    /* braços: contra a perna do mesmo lado */
    const bal = Math.cos((fs - .02) * Math.PI * 2), A = C.braco, livre = !b.arma, k = livre ? 1 : A.arma;
    const amp = mix(A.anda, A.corre, cor) * k, cot = livre ? mix(A.cotoveloAnda, A.cotovelo, cor) : A.cotoveloArma;
    if (mov > 0){
      const alvoB = -amp * bal + (livre ? -4 : 0), daqui = livre ? b.braco * (b.cot > 70 ? .5 : .15) : b.braco;   /* quem nasceu com o gesto no braço guarda parte dele */
      add('braco' + l, (b.braco - (alvoB + daqui)) * PS_RAD * mov, 0, lado * .05 * mov);
      const quer = Math.max(0, cot - (livre ? 14 : 8) * bal * cor), falta = livre ? quer - Math.min(b.cot, 95) : Math.max(0, quer - b.cot) * .8 - 7 * bal;
      add('antebraco' + l, -falta * PS_RAD * mov * (livre && b.cot > 95 ? .4 : 1));
    }
    if (calmo > 0){ add('braco' + l, .035 * resp * calmo, 0, lado * (.05 + .035 * resp) * calmo); add('antebraco' + l, (-.10 - .05 * Math.sin(t * 1.7 - .8) - .05 * Math.sin(t * .62 + lado)) * calmo); add('mao' + l, .05 * Math.sin(t * 1.7 - 1.4) * calmo); add('ombro' + l, 0, 0, lado * .025 * resp * calmo); }
  }
  /* tronco: inclina ao correr, o quadril gira com a perna que avança e o peito vai ao contrário */
  const g = Math.cos(ciclo * Math.PI * 2), dois = Math.cos(ciclo * Math.PI * 4 + .6);
  add('raiz', .05 * cor * mov, -.17 * g * mov, .05 * Math.sin(ciclo * Math.PI * 2 + .5) * mov);
  add('coluna', (mix(.05, .2, cor) + .035 * dois * cor) * mov, (s.curva || 0) * .22 + .12 * g * mov, 0);
  add('peito', .02 * mov, .16 * g * mov, -.03 * g * mov);
  add('cabeca', -(mix(.03, .2, cor) + .03 * dois * cor) * mov, (s.curva || 0) * .27 - .10 * g * mov, (s.curva || 0) * .11);
  if (calmo > 0){ add('peito', .045 * resp * calmo); add('coluna', .02 * Math.sin(t * 1.7 - .5) * calmo, -.05 * pes * calmo, -.045 * pes * calmo); add('raiz', 0, .06 * pes * calmo, .05 * pes * calmo); }
  R.passo = {mov, cor, ciclo};
  return true;
}
/* depois da pose: o quadril desce até o pé mais baixo tocar o chão; correndo, um pequeno voo entre as passadas */
function passadaChao(R, s, dt){
  const B = R.passada; if (!B || !B.ok || !R.por.raiz) return;
  const vale = s.estado === 'livre' ? 1 : 0, P = R.passo || {mov:0, cor:0, ciclo:0};
  let alvo = 0;
  if (vale){
    const y = R.por.raiz.position.y, baixo = Math.min(passadaPeY(R, 'E'), passadaPeY(R, 'D')) - y;
    const voo = PASSADA.salto * P.cor * P.mov * Math.max(0, Math.cos((P.ciclo * 2 - .86) * Math.PI * 2));
    alvo = Math.max(-.42, Math.min(.34, B.pe0 - (baixo + B.y0))) + voo;
  }
  R.chaoY = (R.chaoY || 0) + (alvo - (R.chaoY || 0)) * (1 - Math.exp(-dt * (vale ? 26 : 14)));
  R.por.raiz.position.y = B.y0 + R.chaoY + (R.coreoY || 0);
}
