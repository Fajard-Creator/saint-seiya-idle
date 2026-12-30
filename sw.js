/* KLEOS v1.21 (v1.22: limite da mídia): service worker (versão instalável). Rede primeiro para o código, para as atualizações chegarem na hora;
   a cópia guardada só entra sem internet. Mídia de assets/: cópia guardada primeiro, atualizada em segundo plano.
   Trocar VERSAO a cada versão publicada. Desligador de emergência: docs/sw-desligar.js (publicar no lugar deste). */
const VERSAO = 'kleos-1.58';   /* C3PO A7: SW sem custo no caminho crítico */
const MIDIA_MAX = 500;   /* v1.22: limite de arquivos de mídia guardados; os mais antigos saem primeiro */
const CODIGO = VERSAO + '-codigo', MIDIA = 'kleos-midia';   /* mídia com nome fixo: sobrevive às trocas de versão (sem rebaixar tudo de novo) */
/* crash/reload iOS: a versao nova NAO assume sozinha no meio da partida (skipWaiting+claim trocava o
   controle e os arquivos sob demanda passavam a vir da versao nova dentro da pagina antiga).
   Ela espera; a pagina avisa e so manda assumir quando o jogador toca em atualizar fora da luta. */
self.addEventListener('message', e => { if (e.data === 'KLEOS_ATUALIZAR') self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('kleos-') && k !== MIDIA && k !== CODIGO) await caches.delete(k);   /* só caches antigos do KLEOS; a mídia fixa fica */
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;   /* vídeo e áudio em pedaços: o navegador cuida */
  const url = new URL(req.url), mesmo = url.origin === self.location.origin;
  const externo = /(^|\.)fonts\.(googleapis|gstatic)\.com$|^cdn\.jsdelivr\.net$|^cdnjs\.cloudflare\.com$/.test(url.hostname);
  if (!mesmo && !externo) return;
  const midia = externo || url.pathname.includes('/assets/');
  e.respondWith(midia ? guardadaAntes(req) : redeAntes(req));
});
async function redeAntes(req){
  const c = await caches.open(CODIGO);
  try { const r = await fetch(req); if (r.ok) c.put(req, r.clone()).catch(() => {}); return r; }   /* guardar não segura a resposta */
  catch (err){ const g = await c.match(req) || await c.match(req, {ignoreSearch:true}); if (g) return g; throw err; }
}
let putsMidia = 0;
async function guardadaAntes(req){
  const c = await caches.open(MIDIA), g = await c.match(req);
  const url = new URL(req.url);
  /* C3PO A7: URL versionada (?v=) ou CDN pinado não muda — hit não revalida; fonte sem versão continua revalidando */
  const pinado = url.searchParams.has('v') || /(^|\.)(jsdelivr\.net|cdnjs\.cloudflare\.com)$/.test(url.hostname) && /[@/]\d/.test(url.pathname);
  if (g && pinado) return g;
  /* 'opaque' = resposta de outro site sem CORS (CSS do Google Fonts): guardada também, senão a fonte some offline */
  const rede = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()).then(() => { if (++putsMidia % 20 === 0) aparar(c); }).catch(() => {}); return r; }).catch(() => null);
  if (g) return g;
  return (await rede) || Response.error();
}
let aparando = false;
async function aparar(c){
  if (aparando) return; aparando = true;
  try { const ks = await c.keys(); for (let i = 0; i < ks.length - MIDIA_MAX; i++) await c.delete(ks[i]); } finally { aparando = false; }
}
