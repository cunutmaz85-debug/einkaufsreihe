const CACHE = 'einkauf-v175';
// v173 (A9): Bilder liegen in einem eigenen Cache, der Versionswechsel überlebt (Dateinamen sind Prüfsummen).
const BILDER = 'einkauf-bilder';
const ASSETS = ['./', './index.html', './style.css', './app.js', './manifest.webmanifest'];
const ZEITLIMIT = 3000; // App-Hülle: so lange auf das Netz warten, danach aus dem Cache
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ASSETS.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== BILDER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// v173 (A9/X1): Die Kopie muss SOFORT gezogen werden. Nach caches.open() ist der Body schon an die Seite gegangen,
// ein späteres res.clone() schlägt dann still fehl (deshalb lag bisher kein einziges Bild im Cache).
function ablegen(cacheName, req, res){
  if (!res || !res.ok || res.type === 'opaque') return;
  const kopie = res.clone();
  caches.open(cacheName).then(c => c.put(req, kopie)).catch(() => {});
}
function mitZeitlimit(req){
  return new Promise((ok, fail) => {
    const t = setTimeout(() => fail(new Error('Zeitlimit')), ZEITLIMIT);
    fetch(req).then(r => { clearTimeout(t); ok(r); }, err => { clearTimeout(t); fail(err); });
  });
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  const pfad = new URL(e.request.url).pathname;
  const bild = /\.(png|jpe?g|webp|gif|svg)$/i.test(pfad);
  if (bild) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
      ablegen(BILDER, e.request, res);
      return res;
    }).catch(() => Response.error())));
    return;
  }
  e.respondWith(mitZeitlimit(e.request).then(res => {
    ablegen(CACHE, e.request, res);
    return res;
  }).catch(() => caches.match(e.request).then(r => r || (e.request.mode === 'navigate' ? caches.match('./index.html') : null)).then(r => r || fetch(e.request)).catch(() => Response.error())));
});
