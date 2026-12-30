/* v0.82 (PDF V3, W03): telemetria de derrota por dificuldade — só no save do jogador, nada sai do aparelho.
   Por templo: tentativas, vitórias, derrotas, lutas no AUTO e quem mais feriu o grupo em cada derrota.
   Na derrota, a tela mostra quem mais causou dano e como evitar esse golpe. O resumo por bloco de 12 templos
   (a3TelResumo) mostra onde os jogadores travam, para calibrar a dificuldade com dados e não no chute. */
const A3_TEL_NOMES = {esqueleto:'Esparto', hoplita:'Hoplita', lobo:'Lobo', satiro:'Sátiro', automato:'Autômato', harpia:'Harpia',
  gorgona:'Górgona', sacerdote:'Sacerdote', ciclope:'Ciclope'};
const A3_TEL_DICAS = {
  esqueleto:'Ele corta logo depois de parar. Ataque quando o golpe dele terminar',
  hoplita:'O escudo segura os golpes comuns. Feche o combo no 3º golpe ou use uma habilidade',
  lobo:'Ele se agacha antes do bote. Esquive para o lado nesse instante',
  satiro:'Ele pula onde você está. Saia do lugar quando ele dobrar as pernas',
  automato:'O pisão atinge tudo em volta. Afaste-se quando ele levantar o pé',
  harpia:'Ela sobe antes de mergulhar em linha reta. Esquive para o lado',
  gorgona:'O olhar verde cobre um leque à frente dela. Saia do leque',
  sacerdote:'O orbe persegue você. Corte-o ou esquive para o lado',
  ciclope:'Saia da marca antes que o Ciclope baixe a clava',
  chefe:'O golpe do guardião sempre vem com marca no chão. Esquive no último instante e encha a postura dele',
  sub:'O Minotauro avança em linha reta. Esquive para o lado e ataque pelas costas',
};
function a3TelChave(f){
  if (!f) return 'perigo';
  if (f.chefe) return 'chefe';
  if (f.sub) return 'sub';
  return f.tipo || 'perigo';
}
function a3TelNome(f, k){
  if (f && f.b && f.b.nome) return f.b.nome;
  return A3_TEL_NOMES[k] || (k === 'perigo' ? 'Armadilhas do templo' : k);
}
/* chamado em a3dSofrer, depois de o dano ser calculado */
function a3TelDano(J, fonte, v){
  if (!J || !(v > 0)) return;
  const k = a3TelChave(fonte), D = J.telDano || (J.telDano = {});
  const r = D[k] || (D[k] = {v:0, nome:a3TelNome(fonte, k)}); r.v += v;
}
function a3TelEstado(){ const E = a3dEstado(); return E.tel || (E.tel = {}); }
/* quem mais feriu o grupo nesta luta: {k, nome, parte (0–1)} */
function a3TelPior(J){
  const D = J && J.telDano; if (!D) return null;
  const ks = Object.keys(D); if (!ks.length) return null;
  const tot = ks.reduce((s, k) => s + D[k].v, 0), k = ks.sort((a, b) => D[b].v - D[a].v)[0];
  return {k, nome:D[k].nome, parte:tot ? D[k].v / tot : 0};
}
/* C3PO A12: contadores agregados p/ decidir depois (tempo, modo, dom, grupo,
   faixa poder/recomendado, 1ª vitória × repetição). Só no save; formato antigo segue legível. */
function a3TelExtra(J, r){
  r.tempo = (r.tempo || 0) + Math.max(0, J.tempo || 0);
  const modo = J.auto ? (J.semi ? 'semi' : 'auto') : 'manual';
  r.modo = r.modo || {}; r.modo[modo] = (r.modo[modo] || 0) + 1;
  if (J.domId){ r.dom = r.dom || {}; r.dom[J.domId] = (r.dom[J.domId] || 0) + 1; }
  const grupo = [J.h, ...(J.aliados || [])].filter(Boolean);
  r.grupoSoma = (r.grupoSoma || 0) + grupo.length; r.grupoN = (r.grupoN || 0) + 1;
  const rec = typeof A3D === 'object' && A3D.recomendado ? A3D.recomendado(J.nivel) : 0;
  if (rec > 0){ r.poderFaixaSoma = (r.poderFaixaSoma || 0) + grupo.reduce((s, h) => s + (h.poder || 0), 0) / rec; r.poderFaixaN = (r.poderFaixaN || 0) + 1; }
  if (J.nivel > a3dEstado().max) r.prim = (r.prim || 0) + 1; else r.rep = (r.rep || 0) + 1;
}
/* chamado em a3dFim */
function a3TelFim(J, venceu){
  if (!J || J.telFeito) return; J.telFeito = true;
  const T = a3TelEstado(), n = J.nivel, r = T[n] || (T[n] = {t:0, v:0, d:0, a:0, c:{}});
  r.t++; if (venceu) r.v++; else r.d++; if (J.auto) r.a++;
  a3TelExtra(J, r);
  if (!venceu){ const p = a3TelPior(J); if (p) r.c[p.k] = (r.c[p.k] || 0) + 1; }
}
/* C3PO: abandono conta como tentativa (campo novo ab; resumos antigos seguem lendo t/v/d/a) */
function a3TelAbandono(J){
  if (!J || J.telFeito) return; J.telFeito = true;
  const T = a3TelEstado(), n = J.nivel, r = T[n] || (T[n] = {t:0, v:0, d:0, a:0, c:{}});
  r.t++; r.ab = (r.ab || 0) + 1; if (J.auto) r.a++;
  a3TelExtra(J, r);
}
/* linha da tela de derrota (HTML) ou '' */
function a3TelDica(J){
  const p = a3TelPior(J); if (!p) return '';
  const d = A3_TEL_DICAS[p.k];
  return `<p class="a3-tel"><span>Quem mais feriu: <b>${p.nome}</b> (${Math.round(p.parte * 100)}% do dano)</span>${d ? `<small>${d}</small>` : ''}</p>`;
}
/* resumo por bloco de 12 templos (a "dificuldade"): tentativas, derrotas, taxa e a causa mais comum */
function a3TelResumo(){
  const T = a3TelEstado(), B = {};
  for (const n of Object.keys(T)){
    const r = T[n], b = Math.floor((Number(n) - 1) / 12), o = B[b] || (B[b] = {bloco:b + 1, templos:`${b * 12 + 1}–${b * 12 + 12}`, t:0, v:0, d:0, a:0, ab:0, c:{}});
    o.t += r.t; o.v += r.v; o.d += r.d; o.a += r.a; o.ab += r.ab || 0; for (const k in r.c) o.c[k] = (o.c[k] || 0) + r.c[k];
  }
  return Object.values(B).sort((x, y) => x.bloco - y.bloco).map(o => {
    const top = Object.keys(o.c).sort((a, b) => o.c[b] - o.c[a])[0];
    return {...o, taxaDerrota:o.t ? o.d / o.t : 0, causa:top || null};
  });
}
