// Start: App lädt ohne Fehler, Startbild verschwindet, alle Reiter lassen sich öffnen.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { umgebung, reiter, warte } = require('./helfer');

const u = umgebung();

test('Erster Start: keine Konsolen- oder Seitenfehler, Startbild verschwindet', async () => {
  const p = await u.neueSeite({ warteSplash: true });
  const info = await p.evaluate(() => ({ ver: APP_VERSION, stand: document.getElementById('versionStand').innerText, tab: S.ui.tab, kat: S.katalog.length }));
  assert.match(info.ver, /^v\d+$/);
  assert.ok(info.stand.includes(info.ver), 'Versionsanzeige nennt APP_VERSION: ' + info.stand);
  assert.ok(info.kat > 50, 'Katalog ist gefüllt');
  assert.equal(await p.isVisible('#v-liste'), true, 'Liste ist der Startreiter');
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

test('Alle vier Reiter öffnen ohne Fehler', async () => {
  const p = await u.neueSeite();
  for (const [name, id] of [['Auswahl', 'v-check'], ['Preise', 'v-preise'], ['Übersicht', 'v-ueber'], ['Liste', 'v-liste']]) {
    await reiter(p, name);
    await warte(p, i => !document.getElementById(i).classList.contains('hide'), id);
  }
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

test('Neuladen mit gespeicherten Daten: Startbild kurz, keine Fehler', async () => {
  const p = await u.neueSeite();
  await p.reload();
  await p.waitForFunction(() => !document.getElementById('splash'), null, { timeout: 5000 });
  assert.equal(await p.evaluate(() => localStorage.getItem('einkauf.v1') !== null), true, 'Zustand liegt im localStorage');
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});
