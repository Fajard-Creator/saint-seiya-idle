/* =========================================================
   ARENAS DOS TITÃS (v1.50) — piso, borda, céu e o que se move em volta, um lugar por titã.
   ========================================================= */
function t3Arena(J,S,T,e){
  const disco=a3SolDisco(T,J);disco.position.set(0,S.piso-.01,S.centro);J.cena.add(disco);
}
