/* DESLIGADOR DE EMERGÊNCIA da versão instalável: se o sw.js der problema, copie este arquivo por cima de sw.js e publique.
   Na visita seguinte ele apaga as cópias guardadas e se remove de todos os aparelhos. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({type:'window'})) c.navigate(c.url);
})()));
