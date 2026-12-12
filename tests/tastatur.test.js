// Tastatur: Tab erreicht Ladenkarten, Listenzeilen, Kacheln und Stift; Enter/Leertaste lösen aus; Escape schließt das Formular.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { umgebung, warte } = require('./helfer');

const u = umgebung();

// Drückt Tab, bis das fokussierte Element zum Selektor passt.
async function tabBis(p, sel, max = 250) {
  for (let i = 0; i < max; i++) {
    await p.keyboard.press('Tab');
    if (await p.evaluate(s => !!document.activeElement && document.activeElement.matches(s), sel)) return true;
  }
  return false;
}
const fokusWeg = p => p.evaluate(() => { window.scrollTo(0, 0); if (document.activeElement) document.activeElement.blur(); });

test('Tab erreicht eine Ladenkarte, Enter startet den Einkauf', async () => {
  const p = await u.neueSeite();
  await p.evaluate(() => { S.artikel = []; S.laden = null; S.ladenAuto = false; S.ui.tab = 'liste'; save(); renderRahmen(); renderAll(); });
  await fokusWeg(p);
  assert.ok(await tabBis(p, '.laden-karte, .lk-karte'), 'Ladenkarte per Tab erreichbar');
  await p.keyboard.press('Enter');
  await warte(p, () => !!S.laden && S.ladenAuto === false);
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

test('Tab erreicht eine Listenzeile, Leertaste hakt ab', async () => {
  const p = await u.neueSeite();
  await p.evaluate(() => { S.artikel = []; S.laden = 'Lidl'; S.aktiv = true; zuListe('Butter', erkenneRegal('Butter')); zuListe('Avocado', erkenneRegal('Avocado')); S.ui.tab = 'liste'; save(); renderRahmen(); renderAll(); });
  await fokusWeg(p);
  assert.ok(await tabBis(p, '.row-haupt'), 'Listenzeile per Tab erreichbar');
  const name = await p.evaluate(() => document.activeElement.dataset.haupt);
  await p.keyboard.press(' ');
  await warte(p, i => S.artikel.find(a => a.id === i).erledigt, name);
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

test('Tab erreicht eine Kachel (Enter legt auf die Liste) und den Stift (Enter öffnet, Escape schließt)', async () => {
  const p = await u.neueSeite();
  await p.evaluate(() => { S.artikel = []; S.laden = 'Lidl'; S.aktiv = true; S.ui.tab = 'check'; save(); renderRahmen(); renderAll(); });
  await fokusWeg(p);
  assert.ok(await tabBis(p, '#checkliste .kat-zeile .kat-tap'), 'Kachel per Tab erreichbar');
  const lab = await p.evaluate(() => document.activeElement.getAttribute('aria-label') || document.activeElement.innerText);
  const vor = await p.evaluate(() => S.artikel.length + '|' + !!document.querySelector('#checkliste .kachel-auf'));
  await p.keyboard.press('Enter');
  await warte(p, v => (S.artikel.length + '|' + !!document.querySelector('#checkliste .kachel-auf')) !== v, vor); // auf die Liste oder Sorten aufgeklappt
  assert.ok(lab, 'Kachel hat eine Beschriftung');

  await p.evaluate(() => { S.artikel = []; uiEdit = null; save(); renderAll(); });
  await fokusWeg(p);
  assert.ok(await tabBis(p, '#checkliste .kat-zeile .kat-stift'), 'Stift per Tab erreichbar');
  await p.keyboard.press('Enter');
  await p.locator('.kat-form').waitFor();
  await warte(p, () => document.activeElement && !!document.activeElement.closest('.kat-form'));
  await p.keyboard.press('Escape');
  await warte(p, () => !document.querySelector('.kat-form'));
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});
