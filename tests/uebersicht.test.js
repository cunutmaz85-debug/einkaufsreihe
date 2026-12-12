// Übersicht: Summen je Woche und Monat stimmen mit der Summe der Einkäufe überein (unabhängig in Node nachgerechnet).
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { umgebung, warte, reiter } = require('./helfer');

const u = umgebung();

// ISO-Woche (Mo–So), unabhängig von der App gerechnet
function isoKey(d) {
  const [y, m, t] = d.split('-').map(Number); const x = new Date(Date.UTC(y, m - 1, t));
  const tag = x.getUTCDay() || 7; x.setUTCDate(x.getUTCDate() + 4 - tag);
  const j = x.getUTCFullYear(); const w = Math.ceil(((x - Date.UTC(j, 0, 1)) / 86400000 + 1) / 7);
  return j + '-W' + String(w).padStart(2, '0');
}
const zahl = t => Number(String(t).replace(/[^\d,-]/g, '').replace(',', '.'));

for (const modus of ['woche', 'monat']) {
  test(`Übersicht ${modus === 'woche' ? 'Woche' : 'Monat'}: jede Zeitraum-Summe = Summe ihrer Einkäufe (ohne Positionen ohne Preis)`, async () => {
    const p = await u.neueSeite();
    // ein zusätzlicher Einkauf mit einer Position ohne Preis
    await p.evaluate(() => {
      S.einkaeufe.push({ id: 'test-ohne', datum: '2026-12-01', laden: 'Rewe', positionen: [{ name: 'Butter', preis: 2.29 }, { name: 'Kohlrabi', anzahl: 1, stueckPreis: null, preis: 0, ohnePreis: true }] });
      save();
    });
    const eink = await p.evaluate(() => S.einkaeufe.filter(e => e.datum).map(e => ({ datum: e.datum, summe: e.positionen.reduce((s, q) => s + (q.ohnePreis ? 0 : (Number(q.preis) || 0)), 0) })));
    const erwartet = {};
    eink.forEach(e => { const k = modus === 'woche' ? isoKey(e.datum) : e.datum.slice(0, 7); erwartet[k] = (erwartet[k] || 0) + e.summe; });
    await reiter(p, 'Übersicht');
    await p.click(`#ausgaben [data-zr="${modus}"]`);
    await warte(p, m => document.querySelector(`#ausgaben [data-zr="${m}"]`).getAttribute('aria-pressed') === 'true', modus);
    const zeilen = await p.evaluate(() => [...document.querySelectorAll('#ausgaben .aus-kopf')].map(x => ({ key: x.dataset.aus, summe: x.querySelector('.aus-summe').innerText })));
    const keys = Object.keys(erwartet).sort().reverse();
    assert.ok(zeilen.length >= 1, 'mindestens ein Zeitraum');
    assert.deepEqual(zeilen.map(z => z.key), keys.slice(0, zeilen.length), 'Zeiträume, neueste zuerst');
    zeilen.forEach(z => assert.ok(Math.abs(zahl(z.summe) - erwartet[z.key]) < 0.006, `${z.key}: angezeigt ${z.summe}, erwartet ${erwartet[z.key].toFixed(2)}`));
    if (zeilen.length === keys.length) {
      const angezeigt = zeilen.reduce((s, z) => s + zahl(z.summe), 0);
      const gesamt = eink.reduce((s, e) => s + e.summe, 0);
      assert.ok(Math.abs(angezeigt - gesamt) < 0.01 * keys.length, `Summe aller Zeiträume ${angezeigt.toFixed(2)} = Summe aller Einkäufe ${gesamt.toFixed(2)}`);
    }
    assert.deepEqual(p.fehler, []);
    await p.ctx.close();
  });
}

test('Übersicht Gesamt: eine Zeile mit der Summe aller Einkäufe', async () => {
  const p = await u.neueSeite();
  const gesamt = await p.evaluate(() => S.einkaeufe.filter(e => e.datum).reduce((s, e) => s + e.positionen.reduce((t, q) => t + (q.ohnePreis ? 0 : (Number(q.preis) || 0)), 0), 0));
  await reiter(p, 'Übersicht');
  await p.click('#ausgaben [data-zr="gesamt"]');
  await warte(p, () => document.querySelectorAll('#ausgaben .aus-kopf').length === 1 && document.querySelector('#ausgaben [data-zr="gesamt"]').getAttribute('aria-pressed') === 'true');
  const summe = zahl(await p.locator('#ausgaben .aus-kopf .aus-summe').innerText());
  assert.ok(Math.abs(summe - gesamt) < 0.006, `angezeigt ${summe}, erwartet ${gesamt.toFixed(2)}`);
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

test('Übersicht: Aufklappen einer Woche zeigt Regale, deren Summe die Wochensumme ergibt', async () => {
  const p = await u.neueSeite();
  await reiter(p, 'Übersicht');
  await p.click('#ausgaben [data-zr="woche"]');
  const kopf = p.locator('#ausgaben .aus-kopf').first();
  const wochensumme = zahl(await kopf.locator('.aus-summe').innerText());
  await kopf.click();
  await warte(p, () => document.querySelector('#ausgaben .aus-kopf').getAttribute('aria-expanded') === 'true' && document.querySelector('#ausgaben .aus-detail'));
  const regale = await p.evaluate(() => [...document.querySelectorAll('#ausgaben .aus-detail .aus-regal-kopf b')].map(b => b.innerText));
  const summe = regale.map(zahl).reduce((s, v) => s + v, 0);
  assert.ok(Math.abs(summe - wochensumme) < 0.011 * Math.max(1, regale.length), `Regale ${summe.toFixed(2)} vs. Woche ${wochensumme}`);
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});
