// Auswahl: Kachel antippen, Haken, Rückgängig, Sorten aufklappen und wählen, Suche, Laden automatisch.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { umgebung, warte, kachel, leererStart } = require('./helfer');

const u = umgebung();
const namen = p => p.evaluate(() => S.artikel.map(a => a.name));

test('Kachel antippen setzt auf die Liste, Haken erscheint; nochmal antippen nimmt herunter, Rückgängig legt zurück', async () => {
  const p = await u.neueSeite();
  await leererStart(p, 'check');
  const k = kachel(p, 'Ananas');
  await k.locator('.kat-tap').click({ position: { x: 60, y: 30 } });
  await warte(p, () => S.artikel.some(a => a.name === 'Ananas'));
  await k.locator('.kat-haken').waitFor();
  assert.equal(await k.locator('.kat-tap').getAttribute('aria-pressed'), 'true');
  assert.match(await p.locator('#toast').innerText(), /auf der Liste/);

  await k.locator('.kat-tap').click({ position: { x: 60, y: 30 } });
  await warte(p, () => S.artikel.length === 0);
  assert.equal(await k.locator('.kat-haken').count(), 0, 'Haken ist weg');
  assert.match(await p.locator('#toast').innerText(), /Rückgängig/);
  await p.click('#toastBtn');
  await warte(p, () => S.artikel.some(a => a.name === 'Ananas'));
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

test('Ohne gewählten Laden startet das Antippen den Einkauf automatisch (ladenAuto)', async () => {
  const p = await u.neueSeite();
  await leererStart(p, 'check');
  await kachel(p, 'Avocado').locator('.kat-tap').click({ position: { x: 60, y: 30 } });
  const z = await warte(p, () => S.artikel.length === 1 && { laden: S.laden, auto: S.ladenAuto, vorn: vordererLaden() });
  assert.equal(z.auto, true);
  assert.equal(z.laden, z.vorn, 'Laden = vorderer Laden im Karussell');
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

test('Kachel mit Sorten klappt in sich auf; Sorte wählen setzt „Apfel (Gala)“ auf die Liste', async () => {
  const p = await u.neueSeite();
  await leererStart(p, 'check');
  const k = kachel(p, 'Apfel');
  await k.locator('.sorten-hinweis').waitFor();
  await k.locator('.kat-tap').click({ position: { x: 60, y: 30 } });
  const auf = p.locator('#checkliste .kachel-auf');
  await auf.waitFor();
  assert.equal(await k.locator('.kat-tap').getAttribute('aria-expanded'), 'true');
  assert.equal(await p.locator('#checkliste .sorten-wahl').count(), 1, 'genau ein Sorten-Menü');
  assert.deepEqual(await namen(p), [], 'Aufklappen legt noch nichts auf die Liste');
  await auf.locator('[data-sorte="Gala"]').click();
  await warte(p, () => S.artikel.some(a => a.name === 'Apfel (Gala)'));
  await kachel(p, 'Apfel').locator('.kat-haken').waitFor();
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

test('Suche „gala“ findet den Apfel über die Sorte; Leeren zeigt wieder alles', async () => {
  const p = await u.neueSeite();
  await leererStart(p, 'check');
  const alle = await p.locator('#checkliste .kat-zeile').count();
  await p.fill('#auswahlSuche', 'gala');
  const treffer = await warte(p, () => { const n = [...document.querySelectorAll('#checkliste .kat-zeile .name b')].map(b => b.innerText); return n.length && n.length < 5 && n; });
  assert.ok(treffer.includes('Apfel'), 'Treffer: ' + treffer.join(', '));
  await p.fill('#auswahlSuche', '');
  await warte(p, n => document.querySelectorAll('#checkliste .kat-zeile').length === n, alle);
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

test('Stift öffnet das Bearbeiten-Formular, ohne etwas auf die Liste zu legen', async () => {
  const p = await u.neueSeite();
  await leererStart(p, 'check');
  await kachel(p, 'Ananas').locator('.kat-stift').click();
  await p.locator('.kat-form').waitFor();
  assert.deepEqual(await namen(p), []);
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});
