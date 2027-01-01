// Panel uygulama olarak yüklenebilsin diye (1 Oca 2027). Önbellek yok: veriler her açılışta ağdan gelir.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="background:#08090C;color:#ECEEF1;font:16px system-ui;padding:24px">Bağlantı yok. İnternete bağlanınca paneli yeniden açın.</body>',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
});
