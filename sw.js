const CACHE = 'einkauf-v171';
const ASSETS = ['./', './index.html', './style.css', './app.js', './manifest.webmanifest'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ASSETS.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  const pfad = new URL(e.request.url).pathname;
  const bild = /\.(png|jpe?g|webp|gif|svg)$/i.test(pfad);
  if (bild) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
      if (res.ok) caches.open(CACHE).then(c => c.put(e.request, res.clone()).catch(() => {}));
      return res;
    }).catch(() => Response.error())));
    return;
  }
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok) { caches.open(CACHE).then(c => c.put(e.request, res.clone()).catch(() => {})); return res; }
    return caches.match(e.request).then(r => r || res);
  }).catch(() => caches.match(e.request).then(r => r || (e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
});
