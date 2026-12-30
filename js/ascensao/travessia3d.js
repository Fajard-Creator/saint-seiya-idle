/* =========================================================
   v0.25: TRAVESSIA PARA O CHEFE (pedido do usuário: "na hora de ir pro boss pode mudar o cenário, não precisa ter
   a porta; uma troca de lugar, com uma tela de carregamento com a imagem do boss").
   - Vencida a última arena antes do templo, há uma pausa curta para a vitória e então a tela escurece.
   - A tela de carregamento mostra a pintura do chefe no santuário, com o nome, o lugar e uma barra que enche.
   - Por trás dela o grupo é levado para DENTRO do templo: a escadaria final, a fachada e a porta nunca aparecem.
   - A tela clareia já no salão e o chefe desperta (a abertura de sempre, em a3dRoteiro).
   Pintura: assets/ascensao/carga-<chefe>.webp (ao lado do HTML, carregada no início da subida). Sem ela, a figura
   pintada do chefe sobre o escuro. O tempo corre com o relógio do jogo (o menu de opções pausa tudo).
   ========================================================= */
const A3D_TRAVESSIA = {espera:.38, entra:.38, segura:2.1, sai:.72, recua:3};   /* segundos; recua = metros depois da entrada do salão */
const A3D_CARGA = {quimera:{arte:'assets/ascensao/carga-quimera.webp', lugar:'Santuário da Quimera', frase:'O ar fica pesado de enxofre. No fundo do templo, algo antigo desperta.'}};
/* pré-carrega a pintura no início da subida (não atrasa a partida: se não chegar a tempo, fica a figura) */
function a3dCargaPreparar(J){
  const C = A3D_CARGA.quimera; J.cargaArte = null;
  if(a3Guardiao(J.nivel).tipo!=='quimera')return;
  const im = new Image(); im.onload = () => { J.cargaArte = C.arte; }; im.src = C.arte;
}
/* a próxima arena (depois de s) é a do chefe? */
function a3dArenaChefeDepois(J, s){
  const i = J.seg.indexOf(s); if (i < 0) return null;
  const prox = J.seg.slice(i + 1).find(x => x.t === 'arena');
  return prox && prox.onda && prox.onda.chefe && !prox.feita ? prox : null;
}
function a3dTravessia(J, alvo){
  if (J.travessia) return;
  J.travessia = {t:0, alvo, levou:false};
  const G=a3Guardiao(J.nivel), C=G.tipo==='quimera'?A3D_CARGA.quimera:{lugar:G.lugar,frase:G.dica}, A = typeof ASSETS_IMG === 'object' ? ASSETS_IMG : {};
  const el = document.createElement('div'); el.className = 'a3-trav'; el.id = 'a3Trav';
  if(G.tita)el.classList.add('a3-tita');
  const arte = G.tita?'':J.cargaArte ? `<div class="a3-trav-arte" style="background-image:url(${J.cargaArte})"></div>`
    : `<div class="a3-trav-arte sem">${G.arte||A[G.img] ? `<img src="${G.arte||A[G.img]}" alt="">` : ''}</div>`;
  el.innerHTML = `${arte}<div class="a3-trav-veu"></div>
    <div class="a3-trav-txt"><small>Templo ${J.nivel} · ${C.lugar}</small><b class="serif" style="--n:${G.nome.length}">${G.nome}</b><p>${C.frase}</p>
      <div class="a3-trav-barra"><i></i></div></div>`;
  J.ov.appendChild(el); J.travEl = el;
  if (typeof som === 'function') som('sombra');   /* passagem grave e curta (a acústica do templo vem sozinha em a3dTemploPasso) */
}
/* a cada quadro (relógio real do jogo) */
function a3dTravessiaPasso(J, real){
  const V = J.travessia; if (!V) return;
  if (typeof a3QuedaPasso === 'function' && a3QuedaPasso(J, V, real)) return;   /* v1.59: nos titãs, a ilha se parte e o grupo cai (queda-ilha.js) */
  const P = A3D_TRAVESSIA, el = J.travEl; V.t += real;
  const t1 = P.espera, t2 = t1 + P.entra, t3 = t2 + P.segura, t4 = t3 + P.sai;
  if (V.t < t1){J.parado=.1;return;}
  J.parado = Math.max(J.parado, V.t < t3 ? .1 : 0);   /* tudo espera enquanto a tela está escura */
  if (el){
    const op = V.t < t2 ? (V.t - t1) / P.entra : V.t < t3 ? 1 : Math.max(0, 1 - (V.t - t3) / P.sai);
    const luz=Math.min(1,Math.max(0,(V.t-t2)/.25));
    if(a3Colossal(J.nivel))el.style.backgroundColor='rgba(3,2,5,'+(1-luz)+')';
    el.style.filter=luz<1?'brightness('+luz+')':'';
    el.style.opacity = op.toFixed(3); el.classList.add('on');
    const barra = el.querySelector('.a3-trav-barra i'); if (barra) barra.style.width = (Math.max(0, Math.min(1, (V.t - t1) / (t3 - t1))) * 100).toFixed(1) + '%';
  }
  if (!V.levou && V.t >= t2){ V.levou = true; a3dLevarAoTemplo(J, V.alvo); }
  if(V.t>=(a3Colossal(J.nivel)?t2:t3)&&!V.abriu){
    V.abriu=true;
    a3dRoteiro(J,true);
  }
  if (V.t >= t4){ if (el) el.remove(); J.travEl = null; J.travessia = null; }
}
/* o grupo aparece dentro do salão do templo, olhando para o altar; a câmera vai junto */
function a3dLevarAoTemplo(J, s){
  const H = J.h, P = A3D_TRAVESSIA;
  a3dExibirSala(J);
  H.y=s.y; H.x = 0; H.z = s.z0 + P.recua; H.vx = H.vz = 0;
  const y = typeof a3dChao === 'function' ? a3dChao(J, H.z) : s.y;
  if (H.grp){ H.grp.position.set(H.x, y, H.z); H.grp.rotation.y = 0; } H.rot = 0;
  for (const A of J.aliados || []){
    const i=J.aliados.indexOf(A), lado=i%2?1:-1;
    const pos=J.aliados.length===5?a3FormacaoSeis(i):null;
    A.y=s.y; A.x = pos?pos.x:lado * (i>1?1.05:J.aliados.length>2?2.5:1.7); A.z = H.z + (pos?pos.z:J.aliados.length>2 && i<2 ? .65 : -1.3); A.vx = A.vz = 0; if (A.grp){ A.grp.position.set(A.x, y, A.z); A.grp.rotation.y = 0; } A.rot = 0;
  }
  if (J.camAlvo) J.camAlvo.set(H.x * .55, y + 1.4, H.z + 2); J.afasta = 1; J.tremor = 0;
  if (J.templo) J.templo.fach = 0;   /* a fachada já não está na frente */
  const o = $('a3Obj'); if (o) o.textContent = 'Derrote o chefe';
}

function a3dExibirSala(J){
  for(const o of J.salaOculta||[])J.cena.add(o);
  J.salaOculta=[];
}
