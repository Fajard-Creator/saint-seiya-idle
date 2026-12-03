/* ---------------- INVENTÁRIO ---------------- */
let invTab = 'baus';
function render_inventario(){
  const I = S.inv, B = $('b-inventario');
  const tabs = [['baus','Baús'],['frag','Fragmentos'],['cartas','Cartas'],['kits','Kits de eventos'],['cons','Consumíveis'],['mat','Materiais de evolução']];
  const box = (ic, n, q, act = '') => `<div class="inv"><span class="qty">×${q}</span><div class="ic">${ic}</div>${n}${act}</div>`;
  const chest = c => `<svg viewBox="0 0 24 24"><rect x="3" y="9" width="18" height="11" rx="2" fill="${c}" stroke="#2a1608"/><path d="M3 9a9 5 0 0 1 18 0" fill="${c}" stroke="#2a1608"/><path d="M3 12h18" stroke="#f7dd8a" stroke-width=".8"/><rect x="10" y="11" width="4" height="4" fill="#f7dd8a"/></svg>`;
  let c = '';
  /* v0.11.1: ícones pintados (Astra) no lugar dos desenhos chapados e emojis; sem a imagem, o antigo continua */
  const ic = (k, reserva) => iconeItem(k, reserva, 'inv-ic');
  if (invTab === 'baus') c = box(ic('bau_eq', chest('#a8702f')), 'Baú de equipamentos', I.bau_eq, I.bau_eq ? `<br><button class="btn gold" onclick="openChest('bau_eq')">Abrir</button>` : '') + box(ic('bau_rec', chest('#7a1f2b')), 'Baú de recompensas', I.bau_rec, I.bau_rec ? `<br><button class="btn gold" onclick="openChest('bau_rec')">Abrir</button>` : '');
  if (invTab === 'frag' || invTab === 'cartas'){ B.innerHTML = `<div class="tabs">${tabs.map(([k, n]) => `<button class="${invTab === k ? 'on' : ''}" onclick="invTab='${k}';render_inventario()">${n}</button>`).join('')}</div>` + (invTab === 'frag' ? htmlInvFragmentos() : htmlInvCartas()); return; }
  if (invTab === 'kits') c = box(ic('kit_evento', '🎁'), 'Kit do Festival Panatenaico', I.kit_evento, I.kit_evento ? `<br><button class="btn gold" onclick="openChest('kit_evento')">Abrir</button>` : '');
  if (invTab === 'cons') c = box(ic('pocao', '🧪'), 'Poção de vida', I.pocao) + box(ic('elixir', '⚗️'), 'Elixir de energia', I.elixir) + box(ic('pergaminho', '📜'), 'Pergaminho de XP', I.pergaminho);
  /* v0.10: materiais universais com ícone pintado; tocar mostra o uso e onde obter */
  if (invTab === 'mat') c = Object.keys(MATERIAIS).filter(k => k !== 'pergaminho').map(k => `<button class="inv inv-mat ${I[k] ? '' : 'zero'}" onclick="ondeObter('${k}')"><span class="qty">×${I[k] || 0}</span><div class="ic">${iconeMaterial(k)}</div>${MATERIAIS[k].n}
    ${k === 'bauMat' && I.bauMat ? `<br><span class="btn gold sm" onclick="event.stopPropagation();const r=abrirBauMateriais();mostrarRw('Baú de materiais',r,'render_inventario();')">Abrir</span>` : ''}</button>`).join('');
  B.innerHTML = `<div class="tabs">${tabs.map(([k, n]) => `<button class="${invTab === k ? 'on' : ''}" onclick="invTab='${k}';render_inventario()">${n}</button>`).join('')}</div>
   <div class="invgrid">${c}</div>
   <div class="note">Peças de equipamento obtidas e ainda não equipadas ficam no <b>armazenamento de equipamentos</b>, acessível pela tela de cada personagem.</div>
   <button class="btn" onclick="detailReturn='inventario';openDetail(S.team.find(Boolean))">Ir ao armazenamento (${S.storage.filter(i => !equippedBy(i.id)).length} peças)</button>`;
}
function openChest(k){
  if (!S.inv[k]) return; S.inv[k]--;
  let got = [];
  if (k === 'bau_eq'){ for (let i = 0; i < 3; i++){ const it = newItem(pick(SLOTS).id, pickRarity(EQ_RAR, [25,30,25,13,6,1])); S.storage.push(it); got.push(`<b style="color:${RAR[it.r].hex}">${it.name}</b> (${RAR[it.r].n})`); if (['epico','lendario','primevo'].includes(it.r)) S.side.epicGot = 1; } }
  else if (k === 'bau_rec'){ S.gold += 5000; S.gems += 50; S.inv.minerio += 15; got = ['5.000 dracmas', '50 diamantes', '15 minério de bronze']; }
  else { S.gems += 150; S.inv.pergaminho += 2; const it = newItem('amuleto', 'epico'); S.storage.push(it); S.side.epicGot = 1; got = ['150 diamantes', '2 pergaminhos de XP', `<b style="color:${RAR.epico.hex}">${it.name}</b>`]; }
  save(); modal(`<h3>Conteúdo</h3><p>${got.join('<br>')}</p><button class="btn gold" onclick="closeModal();render_inventario()">Ok</button>`); renderHud();
}
