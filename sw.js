const CACHE = 'einkauf-v177';
// v173 (A9): Bilder liegen in einem eigenen Cache, der Versionswechsel überlebt (Dateinamen sind Prüfsummen).
const BILDER = 'einkauf-bilder';
// v176: Icons und Startbilder haben feste Namen -> eigener, versionsgebundener Bereich.
const KERN = ['./index.html', './style.css', './app.js'];
const EXTRA = ['./', './sw-anmelden.js', './manifest.webmanifest', './icons/icon-192.png', './icons/apple-touch-icon.png', './favicon.ico'];
const ZEITLIMIT = 3000; // App-Hülle: so lange auf das Netz warten, danach aus dem Cache
const LEERBILD = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 3"><rect width="4" height="3" fill="#D3E2F4"/></svg>';

self.addEventListener('install', e => {
  // v176: cache:'reload' umgeht den HTTP-Cache, damit wirklich die neue Version abgelegt wird.
  // Fehlt eine KERN-Datei, schlägt die Installation fehl und der alte Worker bleibt (statt einer halben App offline).
  e.waitUntil(caches.open(CACHE).then(c => Promise.all([
    ...KERN.map(u => c.add(new Request(u, { cache: 'reload' }))),
    ...EXTRA.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {}))
  ])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE && k !== BILDER).map(k => caches.delete(k)));
    if (self.registration.navigationPreload) { try { await self.registration.navigationPreload.enable(); } catch (_) {} }
    await self.clients.claim();
  })());
});
self.addEventListener('message', e => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
  // v176: Alle Produktfotos für den Offline-Einkauf vorladen (Liste steht in app.js). Wird von sw-anmelden.js angestoßen.
  if (e.data === 'BILDER_VORLADEN') e.waitUntil(bilderVorladen());
});
async function bilderVorladen(){
  const js = await caches.match('./app.js');
  if (!js) return;
  const liste = [...new Set((await js.text()).match(/images\/[0-9a-f]{12}\.(?:jpe?g|png|webp)/g) || [])].map(u => './' + u);
  const c = await caches.open(BILDER);
  // Aufräumen: Fotos, die app.js nicht mehr kennt, fliegen raus.
  const soll = new Set(liste.map(u => new URL(u, self.location).href));
  for (const k of await c.keys()) if (!soll.has(k.url)) await c.delete(k);
  for (const u of liste) {
    if (await c.match(u)) continue;
    try { const r = await fetch(u); if (r.ok) await c.put(u, r); } catch (_) { return; } // offline: abbrechen, später erneut
  }
}
// v173 (A9/X1): Die Kopie muss SOFORT gezogen werden. Nach caches.open() ist der Body schon an die Seite gegangen,
// ein späteres res.clone() schlägt dann still fehl (deshalb lag bisher kein einziges Bild im Cache).
function ablegen(cacheName, key, res){
  if (!res || !res.ok || res.type === 'opaque') return;
  const kopie = res.clone();
  caches.open(cacheName).then(c => c.put(key, kopie)).catch(() => {});
}
// v176: Kommt die Antwort erst nach dem Zeitlimit, wird sie trotzdem abgelegt (bisher ging sie verloren,
// bei schlechtem Netz blieb dadurch dauerhaft die alte Version im Cache).
function netzZuerst(e, key){
  const netz = (e.preloadResponse ? Promise.resolve(e.preloadResponse).then(r => r || fetch(e.request)) : fetch(e.request))
    .then(res => { ablegen(CACHE, key, res); return res; });
  e.waitUntil(netz.catch(() => {}));
  const zeit = new Promise((_, fail) => setTimeout(() => fail(new Error('Zeitlimit')), ZEITLIMIT));
  return Promise.race([netz, zeit]);
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const pfad = url.pathname;

  // Produktfotos: unveränderlich (Prüfsummen-Namen) -> Cache zuerst, sonst Netz, offline ein neutrales Ersatzbild.
  if (/\/images\/[^/]+\.(png|jpe?g|webp|gif|svg)$/i.test(pfad)) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { ablegen(BILDER, req, res); return res; }))
      .catch(() => new Response(LEERBILD, { headers: { 'Content-Type': 'image/svg+xml' } })));
    return;
  }
  // Icons/Startbilder: aus dem Cache, im Hintergrund auffrischen (Namen sind fest, Inhalt kann sich ändern).
  if (/\.(png|jpe?g|webp|gif|svg|ico)$/i.test(pfad)) {
    e.respondWith(caches.match(req).then(r => {
      const netz = fetch(req).then(res => { ablegen(CACHE, req, res); return res; });
      if (r) { e.waitUntil(netz.catch(() => {})); return r; }
      return netz;
    }).catch(() => Response.error()));
    return;
  }
  // Seitenaufrufe: alle Varianten (?ansicht=…, ?aktion=…, /) teilen sich EINEN Eintrag index.html.
  if (req.mode === 'navigate') {
    e.respondWith(netzZuerst(e, './index.html')
      .catch(() => caches.match('./index.html'))
      .then(r => r || offlineSeite()));
    return;
  }
  // App-Dateien: Netz zuerst (mit Zeitlimit), sonst Cache. Suchparameter (?v=176) ignorieren beim Nachschlagen.
  e.respondWith(netzZuerst(e, req)
    .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req)))
    .catch(() => Response.error()));
});
function offlineSeite(){
  return new Response('<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Einkaufsreihe – offline</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;font-family:-apple-system,system-ui,sans-serif;background:#E6EDF6;color:#14213D;text-align:center;padding:24px">' +
    '<div><h1 style="font-size:24px">Gerade offline</h1><p>Die App konnte noch nicht gespeichert werden.<br>Bitte einmal mit Internet öffnen, danach geht sie auch ohne.</p>' +
    '<p><a href="./index.html" style="color:#2670BE;font-weight:700">Erneut versuchen</a></p></div></body></html>',
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
