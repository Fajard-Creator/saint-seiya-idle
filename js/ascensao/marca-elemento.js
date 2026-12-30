/* KLEOS — v0.77: marca do elemento. A habilidade e o especial de qualquer herói (líder ou aliado) deixam, logo
   depois do golpe do kit, um efeito do elemento dele: dois heróis da mesma classe já não lutam igual.
   Chamado por modo3d.js no instante do impacto, junto de a3dTecnicaGrau. Valores PROVISÓRIOS (apresentação). */
const A3D_MARCA = {
  fogo:{n:'Queimadura', cor:0xe2531d, f(J, H, e, k){ for (let i = 1; i <= 3; i++) a3dDepois(J, i * .8, () => { if (e.vivo){ a3dFerir(J, e, .22 * k, {de:H, stun:0}); a3dFx(J, 'vfx/hades-impacto', '#ff8a3a', a3dV(e.x, e.y + e.b.alt * .6, e.z), 1, .2); } }); }},
  gelo:{n:'Congela', cor:0x7fd6ee, f(J, H, e, k){ a3dFerir(J, e, .3 * k, {de:H, stun:.9, forte:true}); }},
  agua:{n:'Maré', cor:0x2f8fd8, f(J, H, e, k){ a3dFerir(J, e, .3 * k, {de:H, empurra:3.2}); }},
  terra:{n:'Quebra', cor:0x9a6b3c, f(J, H, e, k){ a3dFerir(J, e, .35 * k, {de:H, forte:true, postura:18 * k}); }},
  metal:{n:'Fio de Bronze', cor:0x9aa3ad, f(J, H, e, k){ a3dFerir(J, e, .45 * k, {de:H, crit:true}); }},
  sombra:{n:'Dreno', cor:0x6a44a8, f(J, H, e, k){ a3dFerir(J, e, .35 * k, {de:H}); a3dCurar(J, H, .015 * k); }},
  natureza:{n:'Seiva', cor:0x4c9b3c, grupo(J, H, k){ for (const A of a3dHerois(J)) if (Math.hypot(A.x - H.x, A.z - H.z) < 9) a3dCurar(J, A, .03 * k); }},
  luz:{n:'Égide de Luz', cor:0xf2d46a, grupo(J, H, k){ for (const A of a3dHerois(J)) if (Math.hypot(A.x - H.x, A.z - H.z) < 9) A.escudoT = Math.max(A.escudoT || 0, 1.2 * k); }}
};
function a3dElemento(H){
  const c = typeof C === 'function' && C(H.k);
  return H.el || (c && c.el) || null;
}
function a3dMarcaElemento(J, H, estado){
  const el = a3dElemento(H), M = el && A3D_MARCA[el];
  if (!M || (estado !== 'hab' && estado !== 'esp')) return null;
  const k = estado === 'esp' ? 1.6 : 1, r = estado === 'esp' ? 8 : 6;
  a3dDepois(J, .12, () => {
    const G3 = typeof g3 === 'function' && g3(J), anel = (x, z, q, t) => G3 ? g3Chao(J, 'onda', g3Nome(H), x, z, q, t) : a3dOnda(J, x, z, M.cor, q, t);   /* v1.50: na cor de quem fez */
    if (M.grupo){ M.grupo(J, H, k); anel(H.x, H.z, r * (G3 ? .8 : 1), .5); }
    else {
      const alvos = a3dEmVolta(J, H.x, H.z, r).sort((a, b) => Math.hypot(a.x - H.x, a.z - H.z) - Math.hypot(b.x - H.x, b.z - H.z)).slice(0, estado === 'esp' ? 6 : 4);
      for (const e of alvos){ M.f(J, H, e, k); anel(e.x, e.z, 1.4, .35); }
    }
    if (H === J.h) a3dNum(J, a3dV(H.x, H.y + 2.6, H.z), M.n, 'buff');
  });
  return M.n;
}
