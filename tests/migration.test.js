// Migration: Daten in v165 (Commit 3b07909) anlegen, dann auf den aktuellen Stand umschalten, 3× neu laden – nichts darf verloren gehen.
// Die alten Dateien kommen per `git show` in ein Temp-Verzeichnis; der Server schaltet danach auf das Repo um (gleicher Ursprung = gleicher localStorage).
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { REPO, chromium, devices, starteServer, bereit } = require('./helfer');

const ALT_COMMIT = '3b07909';
const ALT_DATEIEN = ['app.js', 'style.css', 'index.html', 'sw.js', 'manifest.webmanifest'];
let tmp, wurzel, server, browser;

before(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'einkaufsreihe-v165-'));
  for (const f of ALT_DATEIEN) fs.writeFileSync(path.join(tmp, f), execFileSync('git', ['show', `${ALT_COMMIT}:${f}`], { cwd: REPO, maxBuffer: 64 * 1024 * 1024 }));
  fs.symlinkSync(path.join(REPO, 'images'), path.join(tmp, 'images'));
  wurzel = tmp;
  server = await starteServer(() => wurzel);
  browser = await chromium.launch();
});
after(async () => {
  if (browser) await browser.close();
  if (server) await server.schliessen();
  if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
});

// Zustand so erfassen, dass er zwischen den Versionen vergleichbar ist
const ZUSTAND = () => {
  const tupel = []; Object.entries(S.preise).forEach(([, l]) => l.forEach(x => tupel.push(x.datum + '|' + x.preis + '|' + (x.bon || ''))));
  return {
    ver: APP_VERSION, artikel: S.artikel.map(a => a.name), tupel,
    eink: S.einkaeufe.map(e => e.id + '=' + einkaufSumme(e).toFixed(2) + '/' + e.positionen.length),
    bonFotos: S.einkaeufe.filter(e => e.bonFoto).map(e => e.id + ':' + e.bonFoto),
    budget: S.budget, zu: S.zuordnung && S.zuordnung['MEIN BON'],
    eigeneFotos: Object.keys(S.eigeneFotos || {}).sort(), tomatenMarker: (S.eigeneFotos || {}).Tomaten,
    fotoGurke: typeof FOTO === 'function' ? !!FOTO({ name: 'Gurke' }) : null,
    filial: Object.fromEntries(Object.entries(S.filialPreise || {}).map(([k, v]) => [k, v && v.Rewe && v.Rewe.preis])),
    angebote: Object.fromEntries(Object.entries(S.angebote || {}).map(([k, v]) => [k, v && v.preis])),
    braeburn: (S.preise['Apfel (Braeburn)'] || []).map(x => x.preis), brauenAlt: Object.keys(S.preise).filter(k => /Brauenbeuren/.test(k)),
    digest: JSON.stringify([S.preise, S.einkaeufe, S.artikel.map(a => [a.name, a.anzahl, a.erledigt]), S.eigeneFotos, S.filialPreise, S.zuordnung, S.katalog.map(k => k.name + '|' + k.regal).sort()]),
  };
};

test('Update von v165 auf den aktuellen Stand: Einkäufe, Preise, Liste, Fotos, Einstellungen bleiben; Neuladen stabil', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
  const p = await ctx.newPage();
  const fehler = [];
  p.on('pageerror', e => fehler.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') fehler.push('console: ' + m.text()); });
  p.on('dialog', d => d.accept());
  await p.goto(server.url);
  await bereit(p);
  const px = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';

  // Daten mit der Logik von v165 anlegen (wie die Inhaberin)
  const vor = await p.evaluate(([px, ZUSTAND_SRC]) => {
    const k = n => S.katalog.find(x => x.name === n);
    ['Äpfel Sorte (Brauenbeuren)', 'Kiwi gold', 'Thunfisch', 'gewürfelt schicken', 'Birnen', 'Gurke', 'Kohlrabi'].filter(n => k(n)).forEach(n => zuListe(n, k(n).regal));
    S.preise['Äpfel Sorte (Brauenbeuren)'] = (S.preise['Äpfel Sorte (Brauenbeuren)'] || []).concat([{ datum: '2026-12-06', preis: 2.39 }]);
    S.preise['gewürfelt schicken'] = (S.preise['gewürfelt schicken'] || []).concat([{ datum: '2026-12-05', preis: 1.79 }]);
    S.eigeneFotos = Object.assign({}, S.eigeneFotos, { Gurke: px, Tomaten: '' });
    S.filialPreise = S.filialPreise || {}; S.filialPreise['Kiwi gold'] = Object.assign({}, S.filialPreise['Kiwi gold'], { Rewe: { preis: 0.99, datum: '2026-12-07' } });
    S.zuordnung['MEIN BON'] = 'Gurke'; S.budget = 120; S.angebote = { 'Kiwi gold': { preis: 0.5, datum: '2026-12-09' } };
    ['Tomaten', 'Zwiebeln'].forEach(n => { const kk = k(n) || S.katalog[0]; zuListe(kk.name, kk.regal); });
    S.laden = 'Lidl'; S.artikel.filter(a => ['Tomaten', 'Zwiebeln'].includes(a.name)).forEach(a => { a.erledigt = true; });
    abschliessen(); save();
    return (0, eval)('(' + ZUSTAND_SRC + ')')();
  }, [px, ZUSTAND.toString()]);
  assert.equal(vor.ver, 'v165', 'Ausgangsstand ist v165');
  assert.ok(vor.artikel.length >= 5, 'Liste in v165 angelegt: ' + vor.artikel);
  assert.ok(vor.eink.length >= 1, 'Einkauf in v165 abgeschlossen');

  // Update: Server liefert ab jetzt den aktuellen Stand
  wurzel = REPO;
  const zustand = [];
  for (let i = 0; i < 3; i++) {
    await p.reload();
    await bereit(p);
    zustand.push(await p.evaluate(src => (0, eval)('(' + src + ')')(), ZUSTAND.toString()));
  }
  const z = zustand[2];
  assert.notEqual(z.ver, 'v165', 'neue Version läuft');
  assert.deepEqual(z.eink, vor.eink, 'alle Einkäufe erhalten (Anzahl, Summen, Positionen)');
  const fehlen = vor.tupel.filter(t => !z.tupel.includes(t));
  assert.deepEqual(fehlen, [], 'kein Preiseintrag verloren (Datum|Preis|Bon)');
  assert.equal(z.artikel.length, vor.artikel.length, 'Liste vollständig: ' + z.artikel);
  for (const n of ['Apfel (Braeburn)', 'Kiwi (gold)', 'Birne']) assert.ok(z.artikel.includes(n), 'migrierter Name auf der Liste: ' + n);
  assert.ok(z.braeburn.includes(2.39) && z.brauenAlt.length === 0, 'Brauenbeuren-Preise bei Apfel (Braeburn)');
  assert.ok(z.eigeneFotos.includes('Gurke') && z.fotoGurke, 'eigenes Foto Gurke erhalten');
  assert.equal(z.tomatenMarker, '', 'Leer-Marker „Foto entfernt“ erhalten');
  assert.equal(z.filial['Kiwi (gold)'], 0.99, 'Filialpreis erhalten und umbenannt');
  assert.equal(z.angebote['Kiwi (gold)'], 0.5, 'Angebot erhalten und umbenannt');
  assert.equal(z.zu, 'Gurke', 'Bon-Zuordnung erhalten');
  assert.equal(z.budget, 120, 'Budget erhalten');
  assert.deepEqual(z.bonFotos, vor.bonFotos, 'Bon-Foto-Pfade unverändert');
  assert.equal(zustand[1].digest, zustand[2].digest, 'Neuladen 2 und 3 ergeben denselben Zustand (Migration stabil)');
  assert.deepEqual(fehler, []);
  await ctx.close();
});
