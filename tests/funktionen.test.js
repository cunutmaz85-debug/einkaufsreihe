// v177: Preis-Hinweis, Weg im Laden, Pfand, Bon in Sekunden, Teuerung, Wischen auf Zeilen, Liste teilen per Link,
// Wischen zwischen Reitern, Migration v176 → v177.
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { REPO, chromium, devices, starteServer, bereit, umgebung, warte, reiter } = require('./helfer');

const u = umgebung();

// Liste bei Lidl mit festen Artikeln
async function listeMit(p, namen, laden = 'Lidl') {
  await p.evaluate(([namen, laden]) => {
    S.artikel = []; S.laden = laden; S.ladenAuto = false; S.aktiv = true;
    namen.forEach(n => { const k = S.katalog.find(x => x.name === n); zuListe(n, k ? k.regal : 'Trockenware'); });
    S.laden = laden; S.ui.tab = 'liste'; save(); renderRahmen(); renderAll(); window.scrollTo(0, 0);
  }, [namen, laden]);
}
const id = (p, n) => p.evaluate(n => S.artikel.find(a => a.name === n && !a.erledigt).id, n);

// Wischen per CDP (Input.dispatchTouchEvent): Start, mehrere Zwischenschritte, Ende
async function wischen(p, x0, y0, x1, y1, schritte = 8) {
  const c = p.__cdp || (p.__cdp = await p.ctx.newCDPSession(p));
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
  for (let i = 1; i <= schritte; i++) {
    await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * i / schritte, y: y0 + (y1 - y0) * i / schritte }] });
  }
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
async function zeilenMitte(p, sel) {
  await p.locator(sel).first().evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const b = await p.locator(sel).first().boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, links: b.x, rechts: b.x + b.width };
}

// ---------- (1) Preis-Hinweis ----------
test('Preis-Hinweis: Rechnung (≥2 Preise, ≥5 %), Abhaken zeigt „teurer als sonst“ im Toast und in der Korbzeile', async () => {
  const p = await u.neueSeite();
  const r = await p.evaluate(() => ({
    zuWenig: preisAbweichung(2, [1.5]),
    klein: preisAbweichung(1.03, [1, 1]),
    teurer: preisAbweichung(2.19, [1.79, 1.79]),
    guenstiger: preisAbweichung(0.8, [1, 1, 1]),
    textG: preisHinweisText(preisAbweichung(0.8, [1, 1, 1])),
    textT: preisHinweisText(preisAbweichung(2.19, [1.79, 1.79])),
  }));
  assert.equal(r.zuWenig, null, 'ein Vergleichspreis reicht nicht');
  assert.equal(r.klein, null, 'unter 5 % kein Hinweis');
  assert.equal(r.teurer.art, 'teurer');
  assert.equal(r.guenstiger.art, 'guenstiger');
  assert.equal(r.textG, '−20 % unter deinem Schnitt');
  assert.match(r.textT, /^teurer als sonst \(sonst 1,79\s€\)$/);

  await p.evaluate(() => { S.preise['Butter'] = [{ datum: '2026-01-01', preis: 1.79 }, { datum: '2026-02-01', preis: 1.79 }, { datum: '2026-03-01', preis: 2.19 }]; S.preise['Gurke'] = [{ datum: '2026-01-01', preis: 0.6 }]; });
  await listeMit(p, ['Butter', 'Gurke']);
  const i = await id(p, 'Butter');
  await p.click(`#listen .row[data-row="${i}"] .row-haupt`);
  await warte(p, () => /Butter im Korb · teurer als sonst \(sonst 1,79/.test(document.getElementById('toast').innerText));
  await p.locator(`#listen .row[data-row="${i}"] .ph-mini.ph-teurer`).waitFor();
  // Gurke hat nur einen Preis: kein Hinweis
  const g = await id(p, 'Gurke');
  await p.click(`#listen .row[data-row="${g}"] .row-haupt`);
  await warte(p, () => document.getElementById('toast').innerText.startsWith('Gurke im Korb') && !/Schnitt|sonst/.test(document.getElementById('toast').innerText));
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

// ---------- (2) Weg im Laden ----------
test('Weg im Laden: sortiert nach gelernter Reihenfolge, „Als Nächstes“ und Hinweis „bei Lidl“', async () => {
  const p = await u.neueSeite();
  await p.evaluate(() => { S.reiheProLaden = { Lidl: [['Eier', 'Butter', 'Gurke'], ['Eier', 'Gurke', 'Butter']] }; });
  await listeMit(p, ['Butter', 'Gurke', 'Eier']);
  const r = await p.evaluate(() => ({
    reihe: [...document.querySelectorAll('#listen .row[data-row]')].map(z => S.artikel.find(a => a.id === z.dataset.row).name),
    naechst: [...document.querySelectorAll('#listen .row.naechstes')].map(z => S.artikel.find(a => a.id === z.dataset.row).name),
    hinweis: document.querySelector('#listen .weg-hinweis').innerText,
  }));
  assert.equal(r.reihe[0], 'Eier', 'Eier zuerst: ' + r.reihe);
  assert.deepEqual(r.naechst, ['Eier']);
  assert.match(r.hinweis, /Sortiert nach deinem Weg bei Lidl/);
  assert.match(r.hinweis, /Als Nächstes: Eier/);
  // nach dem Abhaken rückt der nächste nach
  await p.click(`#listen .row[data-row="${await id(p, 'Eier')}"] .row-haupt`);
  await warte(p, () => /Als Nächstes: (Butter|Gurke)/.test(document.querySelector('#listen .weg-hinweis').innerText) && document.querySelectorAll('#listen .row.naechstes').length === 1);
  // ohne Einkauf kein Hinweis
  await p.evaluate(() => { S.laden = null; save(); renderAll(); });
  assert.equal(await p.locator('#listen .weg-hinweis').count(), 0);
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

// ---------- (3) Pfand ----------
test('Pfand: Erkennung auf dem Bon, Auswertung alter Einkäufe ohne Änderung, „Leergut abgegeben“ mit Rückgängig', async () => {
  const p = await u.neueSeite();
  const r = await p.evaluate(() => {
    const b = bonParsen('LIDL\nWasser still 0,39 A\nPfand 0,25 EM 0,25 A\nPfand 0,25 x 6 1,50 A\nLeergut -3,25\nPfandbon -0,50\nPfandrückgabe -0,25\nSumme 0,14\n10.12.2026');
    return { pfand: b.pfand, pos: b.positionen.map(x => x.bon), art: [pfandArt('Pfand 0,25 EM', 0.25), pfandArt('Leergut', 3.25), pfandArt('Pfandbon', -1), pfandArt('Milch', 1)] };
  });
  assert.deepEqual(r.pfand, { gezahlt: 1.75, zurueck: 4 });
  assert.deepEqual(r.pos, ['Wasser still'], 'Pfand-Zeilen sind keine Artikel');
  assert.deepEqual(r.art, ['gezahlt', 'zurueck', 'zurueck', null]);

  // alte Einkäufe: Pfand in Positionen (älterer Stand) wird gelesen, aber nicht verändert
  const alt = await p.evaluate(() => {
    S.einkaeufe = [
      { id: 'a1', datum: '2026-10-01', positionen: [{ name: 'Wasser', preis: 0.39 }, { name: 'Pfand 0,25 EM', bon: 'Pfand 0,25 EM', preis: 0.25 }, { name: 'Sonstiges', bon: 'Pfand 2,25 EM', preis: 2.25 }] },
      { id: 'a2', datum: '2026-11-01', positionen: [{ name: 'Sonstiges', bon: 'Leergut', preis: -1 }], pfand: undefined },
      { id: 'a3', datum: '2026-11-02', positionen: [], pfand: { gezahlt: 3, zurueck: 0.5 } },
    ];
    S.pfandAbgabe = [];
    save();
    const vorher = JSON.stringify(S.einkaeufe);
    const st = pfandStand();
    renderAll();
    return { st, gleich: vorher === JSON.stringify(S.einkaeufe) };
  });
  assert.deepEqual(alt.st, { gezahlt: 5.5, zurueck: 1.5, abgegeben: 0, offen: 4 });
  assert.ok(alt.gleich, 'Einkäufe unverändert');

  // Liste beim Einkauf: „Pfand offen: 4,00 €“ und Ausgleich
  await listeMit(p, ['Butter']);
  await warte(p, () => /Pfand offen: 4,00/.test(document.querySelector('#listen .pfand-zeile').innerText));
  await p.click('#listen [data-pfand-auf="liste"]');
  await p.locator('#pfandBetrag').waitFor();
  assert.equal(await p.inputValue('#pfandBetrag'), '4,00', 'Betrag vorbelegt');
  await p.fill('#pfandBetrag', '2,75');
  await p.click('[data-pfand-ok="liste"]');
  await warte(p, () => pfandStand().offen === 1.25 && /Pfand offen: 1,25/.test(document.querySelector('#listen .pfand-zeile').innerText));
  await p.click('#toastBtn');
  await warte(p, () => pfandStand().offen === 4 && S.pfandAbgabe.length === 0);
  // Übersicht-Karte
  await reiter(p, 'Übersicht');
  await warte(p, () => !document.getElementById('pfandKarte').classList.contains('hide') && /Pfand offen: 4,00/.test(document.getElementById('pfand').innerText));
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

// ---------- (4) Bon in Sekunden ----------
test('Bon einfügen: liest die Zwischenablage, Zusammenfassung „Artikel · Summe · teurer · günstiger“, Pfand am Einkauf', async () => {
  const p = await u.neueSeite({ kontext: { permissions: ['clipboard-read', 'clipboard-write'] } });
  await p.evaluate(() => {
    S.preise['Butter'] = [{ datum: '2026-01-01', preis: 1.79 }, { datum: '2026-02-01', preis: 1.79 }];
    S.preise['Gurke'] = [{ datum: '2026-01-01', preis: 0.79 }, { datum: '2026-02-01', preis: 0.79 }];
    S.einkaeufe = []; save();
  });
  await reiter(p, 'Übersicht');
  const text = 'LIDL\nButter 2,49 A\nGurke 0,49 A\nTestware Unbekannt 1,00 A\nPfand 0,25 EM 0,25 A\nSumme 4,23\n10.12.2026';
  await p.evaluate(t => navigator.clipboard.writeText(t), text);
  await p.click('#bonEinfuegen');
  await p.locator('#bonVorschau .bon-zusammen').waitFor();
  const z = await p.innerText('#bonVorschau .bon-zusammen');
  assert.match(z, /^3 Artikel · 4,23\s€ · 1 teurer als sonst · 1 günstiger$/);
  assert.ok(await p.locator('#bonUebernehmen').isVisible(), 'Übernehmen sichtbar');
  await p.click('#bonUebernehmen');
  await p.locator('#bonFertig .bon-fertig').waitFor();
  assert.match(await p.innerText('#bonFertig'), /Bon übernommen[\s\S]*1 teurer als sonst/);
  const e = await p.evaluate(() => S.einkaeufe[S.einkaeufe.length - 1]);
  assert.deepEqual(e.pfand, { gezahlt: 0.25, zurueck: 0 });
  assert.equal(e.positionen.length, 3);
  // ohne Zwischenablage: Textfeld öffnet sich
  await p.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }); });
  await p.click('#bonEinfuegen');
  await warte(p, () => !document.getElementById('bonManuell').hidden && document.activeElement === document.getElementById('bonText'));
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

// ---------- (5) Teuerung ----------
test('Teuerung: Warenkorb gewichtet nach Kaufhäufigkeit, ehrlicher Hinweis bei zu wenig Daten', async () => {
  const p = await u.neueSeite();
  const r = await p.evaluate(() => {
    const h = heute(); const vor = n => datumPlus(h, -n);
    // A: vor 120–170 Tagen, B: letzte 90 Tage
    const daten = { preise: {
      Milch: [{ datum: vor(150), preis: 1.00 }, { datum: vor(40), preis: 1.10 }],
      Brot: [{ datum: vor(150), preis: 2.00 }, { datum: vor(30), preis: 2.00 }],
      Butter: [{ datum: vor(140), preis: 2.00 }, { datum: vor(20), preis: 2.20 }],
      Eier: [{ datum: vor(130), preis: 3.00 }, { datum: vor(10), preis: 2.70 }],
      NurAlt: [{ datum: vor(150), preis: 9 }],
      Ausreisser: [{ datum: vor(150), preis: 1 }, { datum: vor(10), preis: 6 }],
    }, einkaeufe: [
      { datum: vor(150), positionen: [{ name: 'Milch' }, { name: 'Milch' }, { name: 'Milch' }] },
      { datum: vor(40), positionen: [{ name: 'Milch' }] },
    ] };
    const t = teuerungAuswerten(daten).quartal;
    // erwartet: Gewichte Milch 4 (Käufe), sonst 2 (Preise)
    const sa = 4 * 1 + 2 * 2 + 2 * 2 + 2 * 3, sb = 4 * 1.1 + 2 * 2 + 2 * 2.2 + 2 * 2.7;
    return { n: t.n, pct: t.pct, soll: (sb / sa - 1) * 100, aus: t.ausreisser, wenig: teuerungAuswerten({ preise: { Milch: daten.preise.Milch }, einkaeufe: [] }).quartal.n };
  });
  assert.equal(r.n, 4);
  assert.equal(r.aus, 1, 'Ausreißer (andere Packungsgröße) nicht gezählt');
  assert.ok(Math.abs(r.pct - r.soll) < 1e-9, r.pct + ' ≠ ' + r.soll);
  assert.equal(r.wenig, 1);

  // Anzeige mit genug Daten
  await p.evaluate(() => {
    const h = heute(); const vor = n => datumPlus(h, -n);
    S.preise = {}; ['A', 'B', 'C', 'D', 'E'].forEach((n, i) => { S.preise['Test' + n] = [{ datum: vor(150), preis: 1 + i }, { datum: vor(20), preis: (1 + i) * 1.1 }]; });
    save(); S.ui.tab = 'ueber'; renderAll();
  });
  await warte(p, () => /\+10,0 %[\s\S]*in den letzten 3 Monaten/.test(document.getElementById('teuerung').innerText));
  // zu wenig Daten
  await p.evaluate(() => { S.preise = { Nur: [{ datum: heute(), preis: 1 }] }; save(); renderAll(); });
  await warte(p, () => /Noch zu wenig Daten/.test(document.getElementById('teuerung').innerText));
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

// ---------- (6) Wischen auf Zeilen ----------
test('Wischen: rechts = in den Korb, links = entfernen (mit Rückgängig), im Korb rechts = zurück; kurzes Wischen tut nichts', async () => {
  const p = await u.neueSeite();
  await listeMit(p, ['Butter', 'Gurke', 'Eier']);
  const b = await id(p, 'Butter');
  let z = await zeilenMitte(p, `#listen .row[data-row="${b}"]`);
  // kurz (unter 35 %): schnappt zurück
  await wischen(p, z.x - 40, z.y, z.x + 20, z.y);
  await warte(p, b => !S.artikel.find(a => a.id === b).erledigt && !document.querySelector('.wisch-grund') && !document.querySelector(`#listen .row[data-row="${b}"]`).style.transform, b);
  // rechts: in den Korb
  z = await zeilenMitte(p, `#listen .row[data-row="${b}"]`);
  await wischen(p, z.links + 30, z.y, z.links + 30 + z.w * 0.6, z.y);
  await warte(p, b => S.artikel.find(a => a.id === b).erledigt === true, b);
  await warte(p, () => /Butter im Korb/.test(document.getElementById('toast').innerText));
  // im Korb nach rechts: zurück auf die Liste
  z = await zeilenMitte(p, `#listen .row[data-row="${b}"]`);
  await wischen(p, z.links + 30, z.y, z.links + 30 + z.w * 0.6, z.y);
  await warte(p, b => S.artikel.find(a => a.id === b).erledigt === false, b);
  // links: entfernen, Rückgängig holt ihn zurück
  const g = await id(p, 'Gurke');
  z = await zeilenMitte(p, `#listen .row[data-row="${g}"]`);
  await wischen(p, z.x + 40, z.y, z.x + 40 - z.w * 0.6, z.y); // (rechts außen liegt der Griff zum Verschieben)
  await warte(p, g => !S.artikel.some(a => a.id === g), g);
  assert.equal(await p.evaluate(() => S.ui.tab), 'liste', 'kein Reiterwechsel beim Zeilen-Wischen');
  await p.click('#toastBtn');
  await warte(p, g => S.artikel.some(a => a.id === g), g);
  // senkrecht: kein Abhaken, kein Entfernen
  const e = await id(p, 'Eier');
  z = await zeilenMitte(p, `#listen .row[data-row="${e}"]`);
  await wischen(p, z.x, z.y, z.x + 8, z.y - 120);
  await p.waitForTimeout(300);
  assert.equal(await p.evaluate(e => S.artikel.find(a => a.id === e).erledigt, e), false);
  assert.equal(await p.evaluate(() => S.artikel.length), 3);
  assert.equal(await p.locator('#listen .row[data-row]').first().evaluate(el => getComputedStyle(el).touchAction), 'pan-y');
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

// ---------- (7) Liste teilen ----------
test('Liste teilen: Link-Rundlauf (Umlaute, Anzahl, Laden), Übernehmen addiert, Hash weg, ungültige Links abgelehnt', async () => {
  const p = await u.neueSeite();
  await listeMit(p, ['Butter', 'Gurke']);
  const link = await p.evaluate(() => {
    S.artikel.find(a => a.name === 'Butter').anzahl = 2;
    S.artikel.push({ id: 'x1', name: 'Äpfel & <b>Birnen</b>', anzahl: 3, menge: '', regal: 'Obst', erledigt: false });
    S.artikel.push({ id: 'x2', name: 'Schon im Korb', anzahl: 1, menge: '', regal: 'Obst', erledigt: true });
    save(); return teilenLink();
  });
  assert.match(link, /#liste=[A-Za-z0-9_-]+$/);
  const rund = await p.evaluate(l => geteilteListeLesen(l.split('#liste=')[1]), link);
  rund.artikel.sort((a, b) => b.anzahl - a.anzahl || a.name.localeCompare(b.name));
  assert.deepEqual(rund, { artikel: [{ name: 'Äpfel & <b>Birnen</b>', anzahl: 3 }, { name: 'Butter', anzahl: 2 }, { name: 'Gurke', anzahl: 1 }], laden: 'Lidl' });
  const schlecht = await p.evaluate(() => {
    const k = o => b64urlKodieren(JSON.stringify(o));
    return [
      geteilteListeLesen('!!!'), geteilteListeLesen(k({ v: 2, a: [['A']] })), geteilteListeLesen(k({ v: 1, a: [] })),
      geteilteListeLesen(k({ v: 1, a: [[5]] })), geteilteListeLesen(k({ v: 1, a: [['A', 0]] })), geteilteListeLesen(k({ v: 1, a: [['A', 1.5]] })),
      geteilteListeLesen(k({ v: 1, a: [['x'.repeat(81)]] })), geteilteListeLesen(k({ v: 1, a: [['__proto__']] })),
      geteilteListeLesen(k({ v: 1, a: Array.from({ length: 201 }, (_, i) => ['A' + i]) })), geteilteListeLesen(k({ v: 1, a: [['A']], l: 'Fremdladen' })),
      geteilteListeLesen('A'.repeat(20000)),
    ];
  });
  assert.ok(schlecht.every(x => x === null), JSON.stringify(schlecht));

  // Empfänger: eigener Kontext, hat schon Butter (1×) auf der Liste
  const q = await u.neueSeite();
  await listeMit(q, ['Butter']);
  await q.goto(link); await bereit(q);
  await q.locator('#geteiltSlot .geteilt-karte').waitFor();
  assert.equal(await q.innerText('#geteiltTitel'), 'Geteilte Liste mit 3 Artikeln übernehmen?');
  assert.ok((await q.innerHTML('#geteiltSlot')).includes('Äpfel &amp; &lt;b&gt;Birnen&lt;/b&gt;'), 'Namen escaped');
  assert.equal(await q.evaluate(() => location.hash), '', 'Hash entfernt');
  await q.click('[data-geteilt="ja"]');
  await warte(q, () => S.artikel.find(a => a.name === 'Butter').anzahl === 3 && S.artikel.find(a => a.name === 'Äpfel & <b>Birnen</b>').anzahl === 3 && S.artikel.some(a => a.name === 'Gurke'));
  assert.equal(await q.locator('#geteiltSlot .geteilt-karte').count(), 0);
  // Rückgängig
  await q.click('#toastBtn');
  await warte(q, () => S.artikel.length === 1 && S.artikel[0].anzahl === 1);
  // ungültiger Link
  await q.goto(q.url().split('#')[0] + '#liste=kaputt%%'); await bereit(q);
  await warte(q, () => /keine gültige Liste/.test(document.getElementById('toast').innerText) && !location.hash);
  assert.deepEqual(p.fehler, []); assert.deepEqual(q.fehler, []);
  await p.ctx.close(); await q.ctx.close();
});

test('Liste teilen: Knopf nutzt navigator.share mit Link, sonst Kopier-Feld', async () => {
  const p = await u.neueSeite({ init: { fn: () => { window.__geteilt = null; navigator.share = d => { window.__geteilt = d; return Promise.resolve(); }; } } });
  await listeMit(p, ['Butter']);
  await p.click('#teilen');
  await warte(p, () => window.__geteilt && /#liste=/.test(window.__geteilt.url));
  await p.evaluate(() => { navigator.share = undefined; });
  await p.click('#teilen');
  await p.locator('#teilenPanel #teilenLink').waitFor();
  assert.match(await p.inputValue('#teilenLink'), /#liste=/);
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

// ---------- (8) Wischen zwischen Reitern ----------
test('Reiter wischen: links = nächster, rechts = voriger; nicht am Rand, nicht auf Karussell, Zeilen, Chips, bei Formular oder senkrecht', async () => {
  const p = await u.neueSeite();
  await p.evaluate(() => { S.artikel = []; S.laden = null; S.ui.tab = 'liste'; S.ladenModus = 'karussell'; save(); renderAll(); window.scrollTo(0, 0); });
  // Karussell: kein Reiterwechsel
  const k = await zeilenMitte(p, '#lkBuehne');
  await wischen(p, k.x + 100, k.y, k.x - 100, k.y);
  await p.waitForTimeout(250);
  assert.equal(await p.evaluate(() => S.ui.tab), 'liste', 'Karussell löst keinen Reiterwechsel aus');
  // freie Fläche (Überschrift der Ladenkarte)
  const t = await zeilenMitte(p, '#startSlot .lk-titel');
  await wischen(p, t.x + 90, t.y, t.x - 90, t.y);
  await warte(p, () => S.ui.tab === 'check' && !document.getElementById('v-check').classList.contains('hide'));
  // Chips (waagerecht scrollbar) in der Auswahl
  const chip = p.locator('#checkliste .kat-menue').first();
  if (await chip.count()) {
    const c = await zeilenMitte(p, '#checkliste .kat-menue');
    await wischen(p, c.x + 90, c.y, c.x - 90, c.y);
    await p.waitForTimeout(250);
    assert.equal(await p.evaluate(() => S.ui.tab), 'check', 'Chips lösen keinen Reiterwechsel aus');
  }
  // linker Rand
  const h = await zeilenMitte(p, '#v-check h2');
  await wischen(p, 10, h.y, 200, h.y);
  await p.waitForTimeout(250);
  assert.equal(await p.evaluate(() => S.ui.tab), 'check', 'linker Rand ist für die Zurück-Geste');
  // zu kurz / zu senkrecht
  await wischen(p, h.x, h.y, h.x - 40, h.y);
  await wischen(p, h.x + 60, h.y, h.x - 20, h.y + 90);
  await p.waitForTimeout(250);
  assert.equal(await p.evaluate(() => S.ui.tab), 'check');
  // nach rechts: zurück zur Liste
  await wischen(p, h.x - 90, h.y, h.x + 90, h.y);
  await warte(p, () => S.ui.tab === 'liste');
  // Listenzeile: Zeilen-Wischen, kein Reiterwechsel (oben getestet) – hier: offenes Formular sperrt
  await p.evaluate(() => { S.ui.tab = 'check'; save(); renderAll(); window.scrollTo(0, 0); });
  await p.evaluate(() => katFormOeffnen(S.katalog[0].id));
  await p.locator('#checkliste .kat-form').waitFor();
  await p.evaluate(() => document.activeElement && document.activeElement.blur());
  const h2 = await zeilenMitte(p, '#v-check h2');
  await wischen(p, h2.x + 90, h2.y, h2.x - 90, h2.y);
  await p.waitForTimeout(250);
  assert.equal(await p.evaluate(() => S.ui.tab), 'check', 'offenes Formular sperrt');
  // Ende der Reihe: Übersicht → links wischen tut nichts
  await p.evaluate(() => { uiEdit = null; S.ui.tab = 'ueber'; save(); renderAll(); window.scrollTo(0, 0); });
  const a = await zeilenMitte(p, '.ausgaben-karte h2');
  await wischen(p, a.x + 90, a.y, a.x - 90, a.y);
  await p.waitForTimeout(250);
  assert.equal(await p.evaluate(() => S.ui.tab), 'ueber');
  await wischen(p, a.x - 90, a.y, a.x + 90, a.y);
  await warte(p, () => S.ui.tab === 'preise');
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

test('Reiter wischen: zwei Finger lösen nichts aus', async () => {
  const p = await u.neueSeite();
  await p.evaluate(() => { S.artikel = []; S.laden = null; S.ui.tab = 'liste'; save(); renderAll(); window.scrollTo(0, 0); });
  const t = await zeilenMitte(p, '#startSlot .lk-titel');
  const c = await p.ctx.newCDPSession(p);
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: t.x + 90, y: t.y, id: 1 }, { x: t.x + 90, y: t.y + 60, id: 2 }] });
  for (let i = 1; i <= 6; i++) await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: t.x + 90 - 30 * i, y: t.y, id: 1 }, { x: t.x + 90 - 30 * i, y: t.y + 60, id: 2 }] });
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await p.waitForTimeout(250);
  assert.equal(await p.evaluate(() => S.ui.tab), 'liste');
  assert.deepEqual(p.fehler, []);
  await p.ctx.close();
});

// ---------- Migration v176 → v177 ----------
const ALT_COMMIT = 'cb5c1aa';
const ALT_DATEIEN = ['app.js', 'style.css', 'index.html', 'sw.js', 'sw-anmelden.js', 'manifest.webmanifest', 'favicon.ico', 'icon.svg'];
let mTmp, mWurzel, mServer, mBrowser;
before(async () => {
  mTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'einkaufsreihe-v176-'));
  for (const f of ALT_DATEIEN) fs.writeFileSync(path.join(mTmp, f), execFileSync('git', ['show', `${ALT_COMMIT}:${f}`], { cwd: REPO, maxBuffer: 64 * 1024 * 1024 }));
  for (const d of ['images', 'icons']) fs.symlinkSync(path.join(REPO, d), path.join(mTmp, d));
  mWurzel = mTmp;
  mServer = await starteServer(() => mWurzel);
  mBrowser = await chromium.launch();
});
after(async () => {
  if (mBrowser) await mBrowser.close();
  if (mServer) await mServer.schliessen();
  if (mTmp) fs.rmSync(mTmp, { recursive: true, force: true });
});

test('Migration v176 → v177: alle Daten bleiben, Pfand alter Einkäufe wird nur gelesen, Neuladen stabil', async () => {
  const ctx = await mBrowser.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
  const p = await ctx.newPage(); const fehler = [];
  p.on('pageerror', e => fehler.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') fehler.push('console: ' + m.text()); });
  await p.goto(mServer.url); await bereit(p);
  await p.evaluate(() => {
    ['Butter', 'Gurke', 'Tomaten'].forEach(n => { const k = S.katalog.find(x => x.name === n); if (k) zuListe(k.name, k.regal); });
    S.einkaeufe.push({ id: 'altPfand', datum: '2026-10-01', laden: 'Lidl', positionen: [{ name: 'Wasser', preis: 0.39, bon: 'Wasser' }, { name: 'Sonstiges', preis: 1.5, bon: 'Pfand 0,25 x 6' }] });
    S.budget = 99; S.reiheProLaden = { Lidl: [['Gurke', 'Butter']] }; save();
  });
  await p.reload(); await bereit(p); // v176 selbst ordnet beim Laden noch zu (z. B. Bon-Namen) – Ausgangsstand ist der zweite Start
  const vor = await p.evaluate(() => { const d = JSON.parse(JSON.stringify(S)); delete d.rev; delete d.ui; return { ver: APP_VERSION, d }; });
  assert.equal(vor.ver, 'v176');
  mWurzel = REPO;
  const stand = [];
  for (let i = 0; i < 3; i++) {
    await p.reload(); await bereit(p);
    stand.push(await p.evaluate(() => { const d = JSON.parse(JSON.stringify(S)); delete d.rev; delete d.ui; const st = pfandStand(); save(); return { ver: APP_VERSION, d, pfand: st }; }));
  }
  const z = stand[2];
  assert.equal(z.ver, 'v177');
  for (const k of Object.keys(vor.d)) assert.deepEqual(z.d[k], vor.d[k], 'Feld unverändert: ' + k);
  assert.equal(z.pfand.gezahlt >= 1.5, true, 'Pfand im alten Einkauf erkannt');
  assert.deepEqual(stand[1].d, stand[2].d, 'Neuladen stabil');
  assert.deepEqual(fehler, []);
  await ctx.close();
});
