// Newest files first, so updates show at once. With slow or no internet, use the copy saved on the phone.
const CACHE = 'lahore-cards', WAIT = 3000;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const net = fetch(r, { cache: 'no-cache' }).then(x => { if (x.ok) cache.put(r, x.clone()); return x });
    net.catch(() => {});
    const old = await cache.match(r, { ignoreSearch: true });
    if (!old) return net;
    return Promise.race([net.catch(() => old), new Promise(ok => setTimeout(ok, WAIT, old))]);
  })());
});
