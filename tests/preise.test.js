// Preise: eine Zeile je Artikel (Sorten laufen unter dem Grundartikel), Aufklappen zeigt den Verlauf.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { umgebung, warte, reiter } = require('./helfer');

const u = umgebung();

test('Preise: jede Zeile ist ein anderer Artikel, keine Sorten-Unterzeilen', async () => {
  const p = await u.neueSeite();
  await p.evaluate(() => {
    S.preise['Apfel (Gala)'] = [{ datum: '2026-11-01', preis: 2.49 }];
    S.preise['Apfel (Elstar)'] = [{ datum: '2026-11-02', preis: 2.19 }];
    save();
  });
  await reiter(p, 'Preise');
  const mehr = p.locator('#preisliste [data-preise-alle]');
  if (await mehr.count()) { await mehr.click(); await warte(p, () => document.querySelector('#preisliste [data-preise-alle]').getAttribute('aria-expanded') === 'true'); }
  const zeilen = await p.evaluate(() => [...document.querySelectorAll('#preisliste tr.prow')].map(r => ({ art: r.dataset.preisArt, name: r.querySelector('td b').innerText })));
  assert.ok(zeilen.length > 10, 'genug Zeilen: ' + zeilen.length);
  const arten = zeilen.map(z => z.art);
  assert.equal(new Set(arten).size, arten.length, 'keine doppelten Artikel');
  const sortenZeilen = await p.evaluate(a => a.filter(n => { const t = sorteTeile(n); return t && hatSorten(t.basis); }), arten);
  assert.deepEqual(sortenZeilen, [], 'keine Zeile „Grundartikel (Sorte)“');
  assert.ok(arten.includes('Apfel'), 'Apfel hat eine Zeile');
  assert.equal(zeilen.filter(z => /↳/.test(z.name)).length, 0, 'keine Unterzeilen');
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

test('Preise: Antippen klappt den Verlauf auf, Sortenpreise erscheinen unter dem Grundartikel', async () => {
  const p = await u.neueSeite();
  await p.evaluate(() => {
    S.preise['Apfel (Gala)'] = [{ datum: '2026-11-01', preis: 2.49 }];
    S.preise['Apfel (Elstar)'] = [{ datum: '2026-11-02', preis: 2.19 }];
    save();
  });
  await reiter(p, 'Preise');
  const mehr = p.locator('#preisliste [data-preise-alle]');
  if (await mehr.count()) await mehr.click();
  const z = p.locator('#preisliste tr.prow[data-preis-art="Apfel"]');
  await z.click();
  await warte(p, () => document.querySelector('#preisliste tr.prow[data-preis-art="Apfel"]').getAttribute('aria-expanded') === 'true');
  const detail = await p.locator('#preisliste tr.pdetail').innerText();
  assert.match(detail, /2,49/);
  assert.match(detail, /2,19/);
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});
