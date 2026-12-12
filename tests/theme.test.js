// Darstellung: hell/dunkel umschalten ohne Fehler, Wahl bleibt nach Neuladen, „wie Gerät“ folgt dem System.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { umgebung, warte, reiter, bereit } = require('./helfer');

const u = umgebung();
const thema = p => p.evaluate(() => document.documentElement.getAttribute('data-theme'));

test('Themeknopf schaltet wie Gerät → dunkel → hell → wie Gerät, alle Reiter ohne Fehler', async () => {
  const p = await u.neueSeite({ kontext: { colorScheme: 'light' } });
  assert.equal(await thema(p), 'light', 'wie Gerät (hell)');
  await p.click('#themeBtn');
  await warte(p, () => document.documentElement.getAttribute('data-theme') === 'dark' && localStorage.getItem('einkauf.theme') === 'dark');
  for (const r of ['Auswahl', 'Preise', 'Übersicht', 'Liste']) await reiter(p, r);
  await p.click('#themeBtn');
  await warte(p, () => document.documentElement.getAttribute('data-theme') === 'light' && localStorage.getItem('einkauf.theme') === 'light');
  for (const r of ['Auswahl', 'Preise', 'Übersicht', 'Liste']) await reiter(p, r);
  await p.click('#themeBtn');
  await warte(p, () => localStorage.getItem('einkauf.theme') === 'system');
  assert.match(await p.getAttribute('#themeBtn', 'aria-label'), /wie Gerät/);
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

test('Feste Wahl „hell“ bleibt nach Neuladen trotz dunklem System; „wie Gerät“ folgt dem System', async () => {
  const p = await u.neueSeite({ kontext: { colorScheme: 'dark' } });
  assert.equal(await thema(p), 'dark', 'wie Gerät (dunkel)');
  await p.click('#themeBtn'); // → dunkel (fest)
  await p.click('#themeBtn'); // → hell (fest)
  await warte(p, () => localStorage.getItem('einkauf.theme') === 'light');
  await p.reload(); await bereit(p);
  assert.equal(await thema(p), 'light', 'feste Wahl „hell“ schlägt das dunkle System');
  const farbe = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await p.click('#themeBtn'); // → wie Gerät (dunkel)
  await warte(p, () => document.documentElement.getAttribute('data-theme') === 'dark');
  await warte(p, f => getComputedStyle(document.body).backgroundColor !== f, farbe);
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});
