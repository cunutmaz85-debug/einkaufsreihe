// Liste: Sorte ändern, −/+, abhaken, Preis im Korb, Abschluss mit/ohne Preis, Einkauf abbrechen + Rückgängig, Laden wechseln.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { umgebung, warte, reiter } = require('./helfer');

const u = umgebung();
const OHNE = 'Testware ohne Preis';

// Liste mit festen Artikeln bei Lidl. Butter hat einen bekannten Preis, OHNE hat keinen.
async function listeMit(p, namen) {
  await p.evaluate(([namen, ohne]) => {
    S.artikel = []; S.laden = 'Lidl'; S.ladenAuto = false; S.aktiv = true;
    S.preise['Butter'] = [{ datum: '2020-01-01', preis: 1.99 }];
    delete S.preise[ohne];
    namen.forEach(n => { const k = S.katalog.find(x => x.name === n); zuListe(n, k ? k.regal : 'Trockenware'); });
    S.ui.tab = 'liste'; save(); renderRahmen(); renderAll(); window.scrollTo(0, 0);
  }, [namen, OHNE]);
}
const id = (p, n) => p.evaluate(n => S.artikel.find(a => a.name === n).id, n);
const zeile = (p, i) => p.locator(`#listen .row[data-row="${i}"]`);

test('Sorte in der Listenzeile ändern (Gala → Elstar)', async () => {
  const p = await u.neueSeite();
  await listeMit(p, ['Apfel (Gala)']);
  const i = await id(p, 'Apfel (Gala)');
  await p.click(`#listen [data-lsorte-auf="${i}"]`);
  await p.locator('#listen .kachel-auf .sorten-wahl').waitFor();
  await p.click(`#listen [data-lsorte-id="${i}"][data-lsorte="Elstar"]`);
  await warte(p, () => S.artikel.length === 1 && S.artikel[0].name === 'Apfel (Elstar)');
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

test('− und + ändern die Anzahl; − bei 1 entfernt mit Rückgängig', async () => {
  const p = await u.neueSeite();
  await listeMit(p, ['Butter']);
  const i = await id(p, 'Butter');
  await p.click(`#listen [data-act="plus"][data-id="${i}"]`);
  await warte(p, i => S.artikel[0].anzahl === 2 && document.querySelector(`#listen .row[data-row="${i}"] .anz`).innerText === '2', i);
  await p.click(`#listen [data-act="minus"][data-id="${i}"]`);
  await warte(p, () => S.artikel[0].anzahl === 1);
  await p.click(`#listen [data-act="minus"][data-id="${i}"]`);
  await warte(p, () => S.artikel.length === 0);
  await p.click('#toastBtn');
  await warte(p, () => S.artikel.some(a => a.name === 'Butter'));
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

test('Abhaken legt in den Korb und zeigt den Preis; Rückgängig holt zurück', async () => {
  const p = await u.neueSeite();
  await listeMit(p, ['Butter', 'Gurke']);
  const i = await id(p, 'Butter');
  await zeile(p, i).locator('.row-haupt').click();
  await warte(p, i => S.artikel.find(a => a.id === i).erledigt && document.querySelector(`#listen .row.done[data-row="${i}"]`), i);
  const tag = await zeile(p, i).locator('.preis-tag').innerText();
  assert.match(tag.replace(/\s+/g, ' '), /1,99/, 'Preis im Korb: ' + tag);
  assert.match(await p.locator('#zielKorbZahl').innerText(), /^1\b/, 'Korbzähler');
  await p.click('#toastBtn');
  await warte(p, i => !S.artikel.find(a => a.id === i).erledigt, i);
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

test('Abschluss mit Preis: Preis im Korb eintragen, Einkauf wird gespeichert, offene Artikel bleiben', async () => {
  const p = await u.neueSeite();
  await listeMit(p, ['Butter', OHNE, 'Gurke']);
  const vorher = await p.evaluate(() => S.einkaeufe.length);
  await zeile(p, await id(p, 'Butter')).locator('.row-haupt').click();
  const iO = await id(p, OHNE);
  await zeile(p, iO).locator('.row-haupt').click();
  const feld = p.locator(`#listen [data-preis-input="${iO}"]`);
  await feld.waitFor();
  await feld.fill('1,29');
  await feld.press('Enter');
  await warte(p, n => (S.preise[n] || []).some(x => x.preis === 1.29), OHNE);
  await p.click('#abschluss');
  const e = await warte(p, v => S.einkaeufe.length === v + 1 && S.einkaeufe[S.einkaeufe.length - 1], vorher);
  const pos = Object.fromEntries(e.positionen.map(q => [q.name, q]));
  assert.equal(pos.Butter.preis, 1.99);
  assert.equal(pos[OHNE].preis, 1.29);
  assert.ok(!pos[OHNE].ohnePreis);
  assert.equal(e.laden, 'Lidl');
  assert.deepEqual(await p.evaluate(() => S.artikel.map(a => a.name)), ['Gurke'], 'offener Artikel bleibt');
  assert.equal(await p.evaluate(() => S.laden), null, 'Einkauf ist beendet');
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

test('Abschluss ohne Preis: Rückfrage, „trotzdem“ speichert mit „Preis fehlt“, Übersicht zeigt es', async () => {
  const p = await u.neueSeite();
  await listeMit(p, [OHNE]);
  const vorher = await p.evaluate(() => S.einkaeufe.length);
  await zeile(p, await id(p, OHNE)).locator('.row-haupt').click();
  await p.locator('#listen [data-preis-input]').waitFor();
  await p.click('#abschluss');
  const frage = p.locator('#abschluss-box .abschluss-frage');
  await frage.waitFor();
  assert.match(await frage.innerText(), /ohne Preis/);
  assert.equal(await p.evaluate(() => S.einkaeufe.length), vorher, 'vor der Bestätigung nichts gespeichert');
  await p.click('[data-abschluss="trotzdem"]');
  const e = await warte(p, v => S.einkaeufe.length === v + 1 && S.einkaeufe[S.einkaeufe.length - 1], vorher);
  assert.deepEqual(e.positionen.map(q => [q.name, q.ohnePreis, q.preis, q.stueckPreis]), [[OHNE, true, 0, null]]);
  await reiter(p, 'Übersicht');
  await p.click('#einkaeufe details.laden-gruppe[data-offen-key="laden:Lidl"] > summary');
  const kopf = p.locator(`#einkaeufe .einkauf-zeile[data-einkauf="${e.id}"]`);
  assert.match(await kopf.innerText(), /1 ohne Preis/);
  await kopf.click();
  await warte(p, () => [...document.querySelectorAll('#einkaeufe .preis-fehlt')].some(x => /Preis fehlt/.test(x.innerText)));
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

test('Abschluss ohne Preis: „Preise eintragen“ speichert nichts und öffnet das Preisfeld', async () => {
  const p = await u.neueSeite();
  await listeMit(p, [OHNE]);
  const vorher = await p.evaluate(() => S.einkaeufe.length);
  await zeile(p, await id(p, OHNE)).locator('.row-haupt').click();
  await p.locator('#listen [data-preis-input]').waitFor();
  await p.click('#abschluss');
  await p.click('[data-abschluss="preise"]');
  await p.locator('#listen [data-preis-input]').waitFor();
  assert.equal(await p.evaluate(() => S.einkaeufe.length), vorher);
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

test('Einkauf abbrechen (zweimal tippen) hält die Liste; Rückgängig stellt Laden und Haken wieder her', async () => {
  const p = await u.neueSeite();
  await listeMit(p, ['Butter', 'Gurke']);
  await zeile(p, await id(p, 'Butter')).locator('.row-haupt').click();
  await warte(p, () => S.artikel.some(a => a.erledigt));
  await p.click('#einkaufAbbrechen');
  await warte(p, () => /Wirklich/.test(document.getElementById('einkaufAbbrechen').innerText));
  await p.click('#einkaufAbbrechen');
  const z = await warte(p, () => S.laden === null && { artikel: S.artikel.map(a => a.name + (a.erledigt ? '✓' : '')) });
  assert.deepEqual(z.artikel.sort(), ['Butter', 'Gurke'], 'Liste bleibt, Haken sind weg');
  assert.match(await p.locator('#toast').innerText(), /abgebrochen/);
  await p.click('#toastBtn');
  const r = await warte(p, () => S.laden === 'Lidl' && S.artikel.filter(a => a.erledigt).map(a => a.name));
  assert.deepEqual(r, ['Butter']);
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

test('Laden wechseln während des Einkaufs behält die Liste', async () => {
  const p = await u.neueSeite();
  await listeMit(p, ['Butter', 'Gurke']);
  await p.click('#ladenWechsel');
  await p.click('[data-laden-neu="Aldi"]');
  await warte(p, () => S.laden === 'Aldi');
  assert.deepEqual((await p.evaluate(() => S.artikel.map(a => a.name))).sort(), ['Butter', 'Gurke']);
  assert.match(await p.locator('#startSlot').innerText(), /Aldi/);
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

test('Ladenkarte antippen startet den Einkauf und öffnet die Auswahl', async () => {
  const p = await u.neueSeite();
  await p.evaluate(() => { S.artikel = []; S.laden = null; S.ladenAuto = false; S.ladenModus = 'liste'; S.ui.tab = 'liste'; save(); renderRahmen(); renderAll(); });
  await p.click('.laden-liste .laden-karte[data-laden="Edeka"]');
  await warte(p, () => S.laden === 'Edeka' && S.ladenAuto === false && S.ui.tab === 'check');
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});
