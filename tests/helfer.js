// Gemeinsame Helfer für die Testsuite (node:test + Playwright).
// - startet einen statischen Server (http-Modul, freier Port) auf ein Verzeichnis (Standard: das Repo)
// - startet Chromium einmal je Testdatei und gibt je Test einen frischen Kontext (iPhone 13, ohne Service Worker)
// - sammelt Seitenfehler und Konsolenfehler je Seite
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { before, after } = require('node:test');

let playwright;
try { playwright = require('playwright'); } catch (e) {
  throw new Error('Playwright fehlt. Global installieren (npm i -g playwright && npx playwright install chromium) oder NODE_PATH setzen. ' + e.message);
}
const { chromium, devices } = playwright;

const REPO = path.resolve(__dirname, '..');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
};

// Statischer Server ohne Cache. wurzel: Verzeichnis oder Funktion, die das Verzeichnis liefert (zum Umschalten, z. B. Migration).
function starteServer(wurzelOpt = REPO) {
  const server = http.createServer((req, res) => {
    const wurzel = typeof wurzelOpt === 'function' ? wurzelOpt() : wurzelOpt;
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const datei = path.join(wurzel, path.normalize(p).replace(/^([/\\])+/, ''));
    if (!datei.startsWith(path.resolve(wurzel))) { res.writeHead(403); res.end(); return; }
    fs.readFile(datei, (err, daten) => {
      if (err) { res.writeHead(404); res.end('nicht gefunden'); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(datei).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(daten);
    });
  });
  return new Promise(ok => server.listen(0, '127.0.0.1', () => {
    const { port } = server.address();
    ok({ url: `http://127.0.0.1:${port}/index.html`, port, schliessen: () => new Promise(r => server.close(r)) });
  }));
}

// Richtet Server und Browser für eine Testdatei ein. Rückgabe: Objekt mit neueSeite().
function umgebung(opt = {}) {
  const u = { server: null, browser: null, kontexte: [] };
  before(async () => {
    u.server = await starteServer(opt.wurzel);
    u.browser = await chromium.launch();
  });
  after(async () => {
    if (u.browser) await u.browser.close();
    if (u.server) await u.server.schliessen();
  });
  // Frischer Kontext + Seite. opts: { warteSplash: true } lässt das Startbild regulär ablaufen.
  u.neueSeite = async (o = {}) => {
    const ctx = await u.browser.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block', ...(o.kontext || {}) });
    if (o.init) await ctx.addInitScript(o.init.fn, o.init.arg);
    const p = await ctx.newPage();
    p.fehler = [];
    p.on('pageerror', e => p.fehler.push('pageerror: ' + e.message));
    p.on('console', m => { if (m.type() === 'error') p.fehler.push('console: ' + m.text()); });
    p.on('dialog', d => (o.dialog === 'dismiss' ? d.dismiss() : d.accept()));
    p.ctx = ctx;
    await p.goto(o.url || u.server.url);
    await bereit(p, o);
    return p;
  };
  u.url = () => u.server.url;
  return u;
}

// Wartet, bis die App gestartet ist (S geladen, Reiter gezeichnet). Entfernt das Startbild, damit es keine Klicks abfängt.
async function bereit(p, o = {}) {
  await p.waitForFunction(() => typeof S === 'object' && S && Array.isArray(S.katalog) && document.readyState !== 'loading' && !!document.querySelector('#tabs'), null, { timeout: 15000 });
  if (o.warteSplash) await p.waitForFunction(() => !document.getElementById('splash'), null, { timeout: 5000 });
  else await p.evaluate(() => { const s = document.getElementById('splash'); if (s) s.remove(); });
}

// Pollt eine Funktion in der Seite, bis sie einen „wahren“ Wert liefert; gibt den Wert zurück.
async function warte(p, fn, arg, timeout = 5000) {
  const h = await p.waitForFunction(fn, arg, { timeout, polling: 'raf' });
  return h.jsonValue();
}

// Pollt eine Node-seitige Prüfung (async), bis sie ohne Fehler durchläuft (für assert-Polling).
async function bisOk(pruefung, timeout = 5000, schritt = 50) {
  const ende = Date.now() + timeout; let letzter;
  for (;;) {
    try { return await pruefung(); } catch (e) { letzter = e; }
    if (Date.now() > ende) throw letzter;
    await new Promise(r => setTimeout(r, schritt));
  }
}

// Reiter über die untere Leiste wechseln.
async function reiter(p, name) {
  await p.getByRole('button', { name, exact: true }).click();
}

// Kachel (Auswahl) über den Katalognamen finden.
function kachel(p, name) {
  return p.locator('#checkliste .kat-zeile', { has: p.locator('.name b', { hasText: new RegExp('^' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }) }).first();
}

// Grundzustand: leere Liste, kein Laden, gewünschter Reiter.
async function leererStart(p, tab = 'check') {
  await p.evaluate(t => { S.artikel = []; S.laden = null; S.ladenAuto = false; S.aktiv = true; S.ui.tab = t; save(); renderRahmen && renderRahmen(); renderAll(); window.scrollTo(0, 0); }, tab);
}

module.exports = { REPO, chromium, devices, starteServer, umgebung, bereit, warte, bisOk, reiter, kachel, leererStart };
