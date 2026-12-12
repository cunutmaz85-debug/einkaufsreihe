// Persistenz: Neuladen behält ladenAuto, standort (PLZ), sortenAus und sortenBasis – alles über die Oberfläche gesetzt.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { umgebung, warte, bereit, kachel, leererStart } = require('./helfer');

const u = umgebung();

test('Neuladen behält ladenAuto, PLZ, entfernte Sorten (sortenAus) und neue Sorten (sortenBasis)', async () => {
  const p = await u.neueSeite();
  await leererStart(p, 'check');

  // ladenAuto: Kachel ohne Laden antippen
  await kachel(p, 'Ananas').locator('.kat-tap').click({ position: { x: 60, y: 30 } });
  const laden = await warte(p, () => S.ladenAuto === true && S.laden);

  // standort: PLZ in den Einstellungen
  await p.click('#einstBtn');
  await p.fill('#plzFeld', '80331');
  await p.click('[data-plz-save]');
  await warte(p, () => S.standort && S.standort.plz === '80331');

  // sortenAus: im Stift-Formular von Apfel „Braeburn“ entfernen
  await p.click('#einstBtn'); // Einstellungen wieder zu
  await kachel(p, 'Apfel').locator('.kat-stift').click();
  await p.locator('.kat-form [data-sorte-weg="Braeburn"]').click();
  await warte(p, () => S.sortenAus && (S.sortenAus.Apfel || []).includes('Braeburn'));

  // sortenBasis: Avocado bekommt die Sorte „Hass“
  await p.evaluate(() => { uiEdit = null; renderCheck(); });
  await kachel(p, 'Avocado').locator('.kat-stift').click();
  await p.fill('#edSorte', 'Hass');
  await p.click('[data-kat-act="sorte-dazu"]');
  await warte(p, () => Array.isArray(S.sortenBasis) && S.sortenBasis.includes('Avocado') && sortenAlle('Avocado').includes('Hass'));

  for (let i = 0; i < 2; i++) {
    await p.reload();
    await bereit(p);
    const z = await p.evaluate(() => ({ laden: S.laden, auto: S.ladenAuto, plz: S.standort && S.standort.plz, aus: S.sortenAus, basis: S.sortenBasis, apfel: sortenAlle('Apfel'), avo: sortenAlle('Avocado'), liste: S.artikel.map(a => a.name) }));
    assert.equal(z.laden, laden, 'Laden bleibt');
    assert.equal(z.auto, true, 'ladenAuto bleibt');
    assert.equal(z.plz, '80331', 'PLZ bleibt');
    assert.deepEqual(z.aus, { Apfel: ['Braeburn'] }, 'sortenAus bleibt');
    assert.ok(!z.apfel.includes('Braeburn') && z.apfel.includes('Gala'), 'Apfel-Sorten: ' + z.apfel);
    assert.deepEqual(z.basis, ['Avocado'], 'sortenBasis bleibt');
    assert.deepEqual(z.avo, ['Hass']);
    assert.deepEqual(z.liste, ['Ananas']);
  }
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

test('Sicherung (typSauber) verliert keines der neuen Felder', async () => {
  const p = await u.neueSeite();
  const d = await p.evaluate(() => {
    S.ladenAuto = true; S.laden = 'Rewe'; S.standort = { plz: '10115' }; S.sortenAus = { Apfel: ['Gala'] }; S.sortenBasis = ['Avocado']; save();
    return typSauber(JSON.parse(JSON.stringify(S)));
  });
  assert.equal(d.ladenAuto, true);
  assert.deepEqual(d.standort, { plz: '10115' });
  assert.deepEqual(d.sortenAus, { Apfel: ['Gala'] });
  assert.deepEqual(d.sortenBasis, ['Avocado']);
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});
