/* =========================================================
   FONTES DE DIAMANTES (todas gratuitas; nenhum pagamento real)
   Pedido do usuário: a obtenção estava escassa (~300/dia só pelas missões
   diárias, com 1 bilhete = 300). Modelos comuns no gênero, implementados aqui
   com números PROVISÓRIOS, centralizados em ECO.diamantes para balanceamento:
   - progressão: 1ª vitória de cada fase, chefes, capítulos, 3 estrelas;
   - tempo: diamantes no AFK; presença diária em ciclo de 7 dias;
   - hábito: metas semanais por missões diárias coletadas;
   - conta: bônus a cada nível; Escadaria do Olimpo: 1ª conquista de cada templo.
   Estimativa (jogador ativo, sem progressão): ~640/dia ≈ 2 bilhetes/dia.
   ========================================================= */
ECO.diamantes = {
  faseNova:25, faseChefe:75, capitulo:500, tresEstrelas:10,   /* História: só na 1ª vez */
  afkMinPorDiamante:8,                                          /* 12 h de AFK = 90 */
  nivelConta:60,                                                /* por nível de conta */
  presenca:[                                                    /* ciclo de 7 dias (recomeça depois do 7º) */
    {gems:60}, {gems:80}, {gems:100, bilheteCarta:1}, {gems:120}, {gems:150}, {gems:180}, {gems:400, bilhetePers:1}],
  semanal:[{n:10, gems:150}, {n:20, gems:200}, {n:30, gems:300}], /* missões diárias coletadas na semana (máx. 35) */
  escadaria:{base:150, porTemplo:25, semBaixas:50},             /* 1ª conquista do templo N: base + N×porTemplo */
};

/* semana ISO (segunda a domingo) a partir de 'AAAA-MM-DD' */
function semanaId(dia){
  const d = new Date(dia + 'T00:00:00Z'), w = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - w + 3);
  const ano = d.getUTCFullYear(), j1 = new Date(Date.UTC(ano, 0, 4));
  return ano + '-S' + String(1 + Math.round(((d - j1) / 864e5 - 3 + ((j1.getUTCDay() + 6) % 7)) / 7)).padStart(2, '0');
}
function prepararDiamantes(s){
  if (!s.presenca || typeof s.presenca !== 'object') s.presenca = {dia:0, ult:''};
  if (!s.semana || s.semana.id !== semanaId(today())) s.semana = {id:semanaId(today()), n:0, marcos:{}};
  if (!Array.isArray(s.diamLog)) s.diamLog = [];
  return s;
}
function ganharDiamantes(n, origem){
  n = Math.floor(n);
  if (!(n > 0)) return 0;
  S.gems += n;
  if (typeof som === 'function') som('diamante', {intervalo:300});
  S.diamLog.unshift({d:today(), n, o:origem}); S.diamLog.length = Math.min(S.diamLog.length, 30);
  return n;
}

/* ---------- História ---------- */
/* chamado ANTES de applyStageClear; devolve o que pagar depois */
function diamantesFase(n, estrelas){
  const D = ECO.diamantes, key = S.chapter + '-' + n, nova = n === S.stage + 1;
  let g = 0;
  if (nova){ g += D.faseNova; if (n % 10 === 0) g += D.faseChefe; if (n >= 30) g += D.capitulo; }
  if (estrelas >= 3 && (S.stars[key] || 0) < 3) g += D.tresEstrelas;
  return g;
}

/* ---------- Presença diária ---------- */
const presencaDisponivel = () => S.presenca.ult !== today();
function coletarPresenca(){
  if (!presencaDisponivel()) return null;
  const i = S.presenca.dia % 7, p = ECO.diamantes.presenca[i];
  S.presenca.dia++; S.presenca.ult = today();
  ganharDiamantes(p.gems, 'Presença diária (dia ' + (i + 1) + ')');
  if (p.bilhetePers) S.inv.bilhetePers = (S.inv.bilhetePers || 0) + p.bilhetePers;
  if (p.bilheteCarta) S.inv.bilheteCarta = (S.inv.bilheteCarta || 0) + p.bilheteCarta;
  save();
  return {dia:i + 1, ...p};
}
function txtPremio(p){ return [`💎 ${p.gems}`, p.bilhetePers ? `🎟 ${p.bilhetePers} bilhete de personagem` : '', p.bilheteCarta ? `🃏 ${p.bilheteCarta} bilhete de carta` : ''].filter(Boolean).join(' + '); }
function abrirPresenca(auto){
  if (auto && !presencaDisponivel()) return;
  const hoje = S.presenca.dia % 7, pode = presencaDisponivel();
  const atual = pode ? hoje : (S.presenca.dia - 1) % 7;
  modal(`<h3>Presença diária</h3><p>Entre todo dia para receber. O ciclo recomeça depois do 7º dia.</p>
    <div class="pres-grade">${ECO.diamantes.presenca.map((p, i) => {
      const feito = pode ? i < hoje : i <= atual;
      return `<div class="pres-dia ${feito ? 'feito' : ''} ${pode && i === hoje ? 'hoje' : ''} ${i === 6 ? 'grande' : ''}"><small>Dia ${i + 1}</small><b>💎 ${p.gems}</b>${p.bilhetePers ? '<em>+ 🎟 bilhete</em>' : p.bilheteCarta ? '<em>+ 🃏 bilhete</em>' : ''}${feito ? '<i>✓</i>' : ''}</div>`; }).join('')}</div>
    ${pode ? `<button class="btn gold" onclick="const r = coletarPresenca(); closeModal(); if (r){ toast('Presença: ' + txtPremio(r)); renderAll(); }">Coletar dia ${hoje + 1}</button>`
           : `<p class="note">Já coletado hoje. Volte amanhã para o dia ${S.presenca.dia % 7 + 1}.</p><button class="btn" onclick="closeModal()">Fechar</button>`}`);
}

/* ---------- Metas semanais ---------- */
function registrarSemanal(){
  if (S.semana.id !== semanaId(today())) S.semana = {id:semanaId(today()), n:0, marcos:{}};
  S.semana.n++;
}
function coletarSemanal(n){
  const m = ECO.diamantes.semanal.find(x => x.n === n);
  if (!m || S.semana.marcos[n] || S.semana.n < n || S.semana.id !== semanaId(today())) return false;
  S.semana.marcos[n] = 1; ganharDiamantes(m.gems, 'Meta semanal (' + n + ' missões)'); save(); return true;
}

/* ---------- Painel "Onde ganhar diamantes" (toque no contador de diamantes) ---------- */
function abrirFontesDiamantes(){
  const D = ECO.diamantes, sem = ECO.diamantes.semanal;
  const dg = CONFIG.missoes.diariaGemas, marcos = CONFIG.missoes.marcos.filter(m => m.rw.gems).reduce((a, m) => a + m.rw.gems, 0);
  modal(`<h3>Onde ganhar diamantes</h3>
    <ul class="fontes-d">
      <li><b>Presença diária</b><span>${presencaDisponivel() ? '<button class="btn gold sm" onclick="closeModal();abrirPresenca()">Coletar hoje</button>' : 'coletada hoje ✓'}</span><small>7 dias: ${D.presenca.map(p => p.gems).join(' · ')} (+ bilhetes nos dias 3 e 7)</small></li>
      <li><b>Missões diárias</b><span>${Object.keys(S.daily.claimed).length}/5 hoje</span><small>${dg} por missão + ${marcos} nos baús de marcos</small></li>
      <li><b>Metas semanais</b><span>${S.semana.n} ${plural(S.semana.n, 'missão na semana', 'missões na semana')}</span><small>${sem.map(m => `<button class="btn sm ${S.semana.marcos[m.n] ? '' : S.semana.n >= m.n ? 'gold' : ''}" ${S.semana.marcos[m.n] || S.semana.n < m.n ? 'disabled' : ''} onclick="if (coletarSemanal(${m.n})){ toast('+${m.gems} diamantes'); abrirFontesDiamantes(); renderAll(); }">${m.n} → 💎 ${m.gems}${S.semana.marcos[m.n] ? ' ✓' : ''}</button>`).join(' ')}</small></li>
      <li><b>História</b><span>1ª vitória</span><small>${D.faseNova} por fase · +${D.faseChefe} no chefe · +${D.capitulo} ao concluir o capítulo · +${D.tresEstrelas} na 1ª vez com 3 estrelas</small></li>
      <li><b>Treino AFK</b><span>acumula sozinho</span><small>1 a cada ${D.afkMinPorDiamante} min (até ${Math.floor(CONFIG.afk.capMin / D.afkMinPorDiamante)} em 12 h)</small></li>
      <li><b>Nível da conta</b><span>Nv ${S.plevel}</span><small>${D.nivelConta} a cada nível</small></li>
      <li><b>Escadaria do Olimpo</b><span>1ª conquista</span><small>${D.escadaria.base + D.escadaria.porTemplo}–${D.escadaria.base + 12 * D.escadaria.porTemplo} por templo · +${D.escadaria.semBaixas} sem baixas</small></li>
      ${(() => { const g = (S.mail || []).filter(m => !m.read && m.gems).reduce((a, m) => a + m.gems, 0);
        return `<li><b>Correio e missões principais</b><span>${g ? `<button class="btn gold sm" onclick="closeModal();openScreen('correio')">Coletar 💎 ${fmt(g)}</button>` : 'eventos'}</span><small>${g ? 'diamantes esperando no Correio' : 'recompensas pontuais'}</small></li>`; })()}
    </ul>
    ${S.diamLog.length ? `<details><summary>Últimos ganhos</summary><ul class="diam-log">${S.diamLog.slice(0, 10).map(x => `<li>${x.d} · +${x.n} · ${x.o}</li>`).join('')}</ul></details>` : ''}
    <button class="btn" onclick="closeModal()">Fechar</button>`);
}
