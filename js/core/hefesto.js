// Economia experimental de equipamentos convencionais. Armadura do protagonista
// e armaduras exclusivas dos heróis seguem as próprias regras de evolução.
const HEFESTO={
  niveis:[1,2,4,7], pesos:[[85,15,0,0,0,0],[72,22,5,1,0,0],[55,27,12,4,1.88,.12],[42,30,17,8,2.75,.25]],
  capitulos:[1,2,2,4,4], quantidades:[5,6,7,8,9], chances:[75,60,45,30,15],
  custos:[500,1250,3000,6500,12000], max:15, reforja:450,
  linhas:[0,1,2,3,3,4], bonus:['hp','atk','def','spd','crit'],
  principais:{arma:['atk'],elmo:['hp'],peitoral:['hp','def'],grevas:['spd'],anel:['crit','atk'],amuleto:['hp','atk']},
  nomes:{hp:'Vida',atk:'Ataque',def:'Defesa',spd:'Velocidade',crit:'Crítico'},
  unidade:{hp:24,atk:3,def:2,spd:.5,crit:.002}
};
function hfPesos(){
  return HEFESTO.pesos[Math.max(0,HEFESTO.niveis.filter(c=>S.chapter>=c).length-1)];
}
// Um modo pode limitar ainda mais o drop, nunca antecipar uma raridade.
// A parte excedente volta às raridades inferiores da mesma faixa.
function hfDistribuicao(pesos){
  const faixa=hfPesos();
  if(!pesos)return faixa.slice();
  const p=faixa.map((v,i)=>Math.min(v,Math.max(0,Number(pesos[i])||0)));
  p[0]+=100-p.reduce((s,v)=>s+v,0);
  return p.map(x=>+x.toFixed(4));
}
function hfChancesBau(){
  return 'Três peças. Chance por peça no capítulo '+S.chapter+' · '+hfPesos().map((x,i)=>x?RAR[EQ_RAR[i]].n+' '+x.toLocaleString('pt-BR')+'%':'').filter(Boolean).join(' · ')+'. Cada tipo tem chance de 1 em 6.';
}
function hfTexto(l){
  return HEFESTO.nomes[l.k]+' +'+(l.k==='crit'?(l.v*100).toFixed(1)+'%':l.v);
}
function hfLinha(it,i=-1){
  const H=HEFESTO,livres=H.bonus.filter(k=>!H.principais[it.slot].includes(k)&&!it.sub.some((l,j)=>i!==j&&l.k===k));
  if(!livres.length)return null;
  const k=pick(livres),t=EQ_RAR.indexOf(it.r)+1;
  return {k,v:+(H.unidade[k]*(1+Math.floor(Math.random()*(2+t)))).toFixed(4)};
}
function hfCriar(it){
  it.sub=[];
  const limite=HEFESTO.linhas[EQ_RAR.indexOf(it.r)]||0;
  for(let j=0;j<limite;j++){
    const l=hfLinha(it);if(l)it.sub.push(l);
  }
  return it;
}
function hfMelhorar(it){
  if(!it||it.lvl>=HEFESTO.max)return false;
  it.lvl++;
  if(it.lvl%3===0){
    if(!it.sub)it.sub=[];
    const limite=HEFESTO.linhas[EQ_RAR.indexOf(it.r)]||0;
    const l=it.sub.length<limite?hfLinha(it):null;
    if(l)it.sub.push(l);
    else if(it.sub.length){
      const b=pick(it.sub),u=HEFESTO.unidade[b.k];
      b.v=+Math.min(u*13,b.v+u).toFixed(4);
    }
  }
  return true;
}
function hfLog(acao,ids,custo,resultado){
  const log=S.hefestoLog||(S.hefestoLog=[]);
  log.push({t:Date.now(),acao,ids,custo,resultado});
  if(log.length>40)log.splice(0,log.length-40);
  save();
}
function hfLivre(it){
  return it&&!it.protegido&&!it.proposta&&!equippedBy(it.id);
}
function hfFundir(ids){
  const H=HEFESTO;
  if(!Array.isArray(ids)||new Set(ids).size!==ids.length)return false;
  const conjunto=ids.map(itemById),a=conjunto[0];
  if(!a||!H.principais[a.slot])return false;
  const i=EQ_RAR.indexOf(a.r),c=H.custos[i];
  if(ids.length!==H.quantidades[i]||!(S.gold>=c)||!(S.chapter>=H.capitulos[i]))return false;
  if(!conjunto.every(x=>hfLivre(x)&&x.slot===a.slot&&x.r===a.r))return false;
  const novo=Math.random()*100<H.chances[i]?newItem(a.slot,EQ_RAR[i+1]):null;
  S.gold-=c;
  if(novo){
    S.storage=S.storage.filter(it=>!ids.includes(it.id));
    S.storage.push(novo);
    if(i>=2)S.side.epicGot=1;
  }
  hfLog('fusão',ids,c,novo?.id||'falha');
  return {novo};
}
function hfSortear(id,i){
  const it=itemById(id),c=HEFESTO.reforja*(1+EQ_RAR.indexOf(it?.r));
  if(!hfLivre(it)||!Number.isSafeInteger(i)||!it.sub?.[i]||!(S.gold>=c))return false;
  const l=hfLinha(it,i);if(!l)return false;
  S.gold-=c;it.proposta={i,l};hfLog('reforja',[id],c,l);return true;
}
function hfAceitar(id,troca){
  const it=itemById(id),p=it?.proposta;
  if(!p||!it.sub?.[p.i])return false;
  if(troca)it.sub[p.i]=p.l;
  delete it.proposta;hfLog('decisão',[id],0,troca?'troca':'mantida');return true;
}
function hfProteger(id){
  const it=itemById(id);if(!it||it.proposta)return;
  it.protegido=!it.protegido;save();hfOficina(id);
}
function hfOficina(id){
  const H=HEFESTO,it=itemById(id);
  if(!it||equippedBy(id))return;
  const i=EQ_RAR.indexOf(it.r),q=H.quantidades[i],c=H.custos[i],r=H.reforja*(i+1);
  const grupo=S.storage.filter(x=>x.id!==id&&x.slot===it.slot&&x.r===it.r&&hfLivre(x)).sort((a,b)=>a.lvl-b.lvl);
  const prop=it.proposta,ind=it.protegido||prop;
  const linhas=(it.sub||[]).map((l,j)=>`<div class="hf-linha"><span>${hfTexto(l)}</span>
   <button class="btn" ${ind||S.gold<r?'disabled':''} onclick="hfSortear('${id}',${j});hfOficina('${id}')">Reforjar · ${r}</button></div>`).join('');
  modal(`<div class="hf"><small>FORJA DE HEFESTO　·　${S.gold.toLocaleString('pt-BR')} dracmas</small>
    <h3>${it.name} +${it.lvl}</h3><div>${rbadge(it.r)} · Poder ${itemPower(it)}</div>
    <div class="hf-linha"><button class="btn" ${prop?'disabled':''} onclick="hfProteger('${id}')">${it.protegido?'Desproteger':'Proteger'}</button>
    <button class="btn gold" ${ind||it.lvl>=H.max||S.gold<enhCost(it)?'disabled':''} onclick="enhance('${id}',true);hfOficina('${id}')">${it.lvl>=H.max?'Refino máximo':'Refinar +1 · '+enhCost(it)}</button></div>
    <p class="note">Refino garantido até +15. A cada três níveis, uma linha pode melhorar. A reforja cobra ao sortear, mesmo se você mantiver a anterior.</p>
    ${linhas}
    ${prop?`<div class="hf-decisao">${hfTexto(it.sub[prop.i])} → ${hfTexto(prop.l)}
      <div class="hf-linha"><button class="btn" onclick="hfAceitar('${id}',false);hfOficina('${id}')">Manter</button><button class="btn gold" onclick="hfAceitar('${id}',true);hfOficina('${id}')">Aceitar</button></div></div>`:''}
    ${q?`<h4>Fusão · ${RAR[EQ_RAR[i+1]].n} · ${H.chances[i]}%</h4>
      <p class="note">Capítulo ${H.capitulos[i]} · ${grupo.length+1}/${q} peças do mesmo tipo. Sucesso consome a peça aberta e as marcadas, incluindo refinamentos. Falha consome só as ${c} dracmas.</p>
      <div id="hfLista">${grupo.map(x=>`<label><input type="checkbox" value="${x.id}"> ${x.name} +${x.lvl} · ${itemPower(x)} de poder</label>`).join('')}</div>
      <button class="btn" ${ind||S.chapter<H.capitulos[i]||grupo.length+1<q||S.gold<c?'disabled':''} onclick="hfConfirmar('${id}')">Revisar fusão · ${c}</button>`:'<p>Primevo · maior raridade convencional</p>'}
    <button class="btn" onclick="closeModal();render_inventario()">Voltar ao arsenal</button></div>`);
}
let hfSelecao;
function hfConfirmar(id){
  const ids=[id,...Array.from(document.querySelectorAll('#hfLista input:checked'),e=>e.value)];
  const i=EQ_RAR.indexOf(itemById(id).r);
  if(ids.length!==HEFESTO.quantidades[i])return toast('Marque mais '+(HEFESTO.quantidades[i]-1)+' peças além da peça aberta.');
  hfSelecao=ids;
  modal(`<h3>Confirmar fusão</h3><p>${ids.map(itemById).map(x=>x.name+' +'+x.lvl).join(' · ')}</p>
   <p>Chance de ${HEFESTO.chances[i]}% de obter uma peça ${RAR[EQ_RAR[i+1]].n} +0. Em caso de sucesso, todas as peças acima serão consumidas. A tentativa custa ${HEFESTO.custos[i]} dracmas mesmo se falhar.</p>
   <button class="btn gold" onclick="hfExecutar()">Confirmar</button><button class="btn" onclick="hfOficina('${id}')">Cancelar</button>`);
}
function hfExecutar(){
  const ids=hfSelecao;hfSelecao=null;
  const f=hfFundir(ids);closeModal();render_inventario();
  if(!f)return toast('Seleção ou saldo indisponível');
  toast(f.novo?'Fusão concluída':'Fusão falhou. Todas as peças foram mantidas.');
  hfOficina(f.novo?.id||ids[0]);
}
