/* =========================================================
   UTILIDADES
   ========================================================= */
const $ = id => document.getElementById(id);
const pick = a => a[Math.floor(Math.random() * a.length)];
/* v1.36: números no padrão brasileiro: 9.999 · 11,7 mil · 236 mil · 3,3 mi · 1,2 bi (vírgula decimal, sem ",0", espaço fino que não quebra) */
const fmt = n => { const c = (v, s) => (v >= 100 ? Math.floor(v) : Math.floor(v * 10) / 10).toLocaleString('pt-BR', {maximumFractionDigits:1}) + '\u202F' + s;
  return n >= 1e9 ? c(n / 1e9, 'bi') : n >= 1e6 ? c(n / 1e6, 'mi') : n >= 1e4 ? c(n / 1e3, 'mil') : Math.floor(n).toLocaleString('pt-BR'); };
const C = id => id === 'protagonista' && typeof protagonistaC === 'function' ? protagonistaC() : ROSTER.find(c => c.id === id);   /* Adendo V3.1: o protagonista não está no ROSTER (gacha) */
const plural = (n, um, varios) => Math.abs(n) === 1 ? um : varios;   /* r15: "1 ramo", "2 ramos" */
function itemById(id){ return S.storage.find(i => i.id === id); }
function itemPower(it){ return Math.round(it.base * (1 + it.lvl * 0.12)); }
function equippedBy(itemId){ for (const cid in S.owned){ for (const sl in S.owned[cid].eq){ if (S.owned[cid].eq[sl] === itemId) return cid; } } return null; }
function tier(cid){ const l = S.owned[cid]?.lvl || 0; return l >= 30 ? 2 : l >= 20 ? 1 : 0; }
/* ---- regras de progressão (fonte única) ---- */
function levelCapOf(o){ const P = CONFIG.progressao; return Math.min(P.nivelMax, Math.max(P.capInicial, (o.capOpen || 0) + P.passoCap)); }
const canLevel = o => o.lvl < levelCapOf(o);
/* [v0.7] o Capítulo 1 concluído libera o Percurso nível 1; cada capítulo seguinte libera o nível correspondente */
function percursoMaxLevel(){ const n = Math.max(0, S.chapter - 1); return n >= 1 ? n : (CONFIG.dev.percursoTeste ? 1 : 0); }
const percursoLiberadoDeVerdade = () => S.chapter - 1 >= 1;
/* conclusão de fase da História: só estado, sem tela (usado pelo resultado da batalha e pelos testes) */
function applyStageClear(n, stars){
  const key = S.chapter + '-' + n, out = {chapterDone:false};
  S.stars[key] = Math.max(S.stars[key] || 0, stars);
  if (n === S.stage + 1){ S.stage++; if (S.stage >= 30){ S.chapter++; S.stage = 0; out.chapterDone = true; } }
  return out;
}
function renovarDiarias(){
  if (!S.daily || S.daily.date < today()) S.daily = freshDaily(); S.daily.mclaimed = S.daily.mclaimed || {}; S.daily.claimed = S.daily.claimed || {}; S.daily.p = S.daily.p || {};
}
function addDaily(k, n = 1){ renovarDiarias(); S.daily.p[k] = (S.daily.p[k] || 0) + n; }
/* nunca devolve uma raridade de peso 0 (antes, um sorteio exatamente 0 podia cair nela) */
function pickRarity(list, weights){ let t = weights.reduce((a,b)=>a+b, 0), x = Math.random()*t, last = list[0];
  for (let i=0;i<list.length;i++){ if (!(weights[i] > 0)) continue; last = list[i]; x -= weights[i]; if (x <= 0) return list[i]; } return last; }
function seeded(seed){ let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; }
