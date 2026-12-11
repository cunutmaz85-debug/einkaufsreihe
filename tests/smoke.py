"""Smoke-Tests für Einkaufsreihe. Aufruf: python3 tests/smoke.py <pfad-zu-web/index.html>"""
import sys, json, os, tempfile
from playwright.sync_api import sync_playwright

PFAD = sys.argv[1] if len(sys.argv) > 1 else "web/index.html"
URL = "file://" + os.path.abspath(PFAD)
ergebnis = []

def pruefe(name, ok, info=""):
    ergebnis.append(ok)
    print(("OK   " if ok else "FEHL ") + name + (" – " + info if info else ""))

with sync_playwright() as p:
    exe = os.environ.get("PW_CHROMIUM") or ("/opt/pw-browsers/chromium" if os.path.isfile("/opt/pw-browsers/chromium") else None)
    b = p.chromium.launch(executable_path=exe) if exe else p.chromium.launch()
    ctx = b.new_context(accept_downloads=True, viewport={"width": 390, "height": 844})
    pg = ctx.new_page()
    fehler = []
    pg.on("pageerror", lambda e: fehler.append(str(e)))
    pg.on("dialog", lambda d: d.accept())
    pg.goto(URL); pg.wait_for_timeout(4500)

    pruefe("Seite lädt ohne Fehler", not fehler, "; ".join(fehler[:2]))

    # Grundpreis
    gp = pg.evaluate("() => grundpreisText('Gouda 400g', 2)")
    pruefe("Grundpreis €/kg aus 400g", "/kg" in gp and "5,00" in gp, gp.strip())
    gl = pg.evaluate("() => grundpreisText('Milch 1,5l', 1.5)")
    pruefe("Grundpreis €/l aus 1,5l", "/l" in gl and "1,00" in gl, gl.strip())
    ohne = pg.evaluate("() => grundpreisText('Bananen', 1.2)")
    pruefe("Kein Grundpreis ohne Mengenangabe", ohne == "", repr(ohne))

    # Undo beim Löschen eines Bons
    pg.evaluate("""() => { S.einkaeufe = (S.einkaeufe||[]).concat([{id:'tst1', datum:'2026-12-01', positionen:[{name:'Testware', preis:2}]}]); save(); }""")
    pg.evaluate("() => bonLoeschen('tst1')")
    weg = pg.evaluate("() => !(S.einkaeufe||[]).some(x => x.id === 'tst1')")
    pruefe("Bon wird gelöscht", weg)
    pg.wait_for_timeout(300)
    pg.evaluate("() => document.getElementById('toastBtn') && document.getElementById('toastBtn').click()")
    da = pg.evaluate("() => (S.einkaeufe||[]).some(x => x.id === 'tst1')")
    pruefe("Rückgängig stellt den Bon wieder her", da)

    # Sicherung als Datei: Export und Wiederherstellung
    with pg.expect_download() as dl:
        pg.evaluate("() => document.getElementById('dateiSichern').click()")
    pfad = os.path.join(tempfile.mkdtemp(), "sicherung.json")
    dl.value.save_as(pfad)
    daten = json.load(open(pfad, encoding="utf-8"))
    pruefe("Sicherungsdatei enthält Katalog, Einkäufe, Preise", all(k in daten for k in ["katalog", "einkaeufe", "preise"]))
    pg.evaluate("() => { S.katalog.push({id:'t2', name:'NachSicherung', regal:'Trockenware'}); save(); }")
    pg.set_input_files("#dateiInput", pfad); pg.wait_for_timeout(600)
    zurueck = pg.evaluate("() => !S.katalog.some(k => k.name === 'NachSicherung')")
    pruefe("Wiederherstellen setzt den gesicherten Stand zurück", zurueck)

    # Dark-Modus: Seite lädt, keine Fehler
    pg.evaluate("() => document.documentElement.setAttribute('data-theme','dark')")
    pg.wait_for_timeout(200)
    pruefe("Dunkelmodus ohne Fehler", not fehler)

    # --- v166: Bon-Import ---
    LIDL = "LIDL\nBio Bananen 1,53 A\n0,512 kg x 2,99 EUR/kg\nJoghurt Natur 0,79 x 2 1,58 A\nButter 2,29 A\nPreisvorteil -0,30\nWasser 6x1,5l 1,74 B\nPfand 1,50 EM 1,50 B\nPfandrückgabe -0,75 B\nzu zahlen 7,59\nKarte 7,59\nMWST% MWST + Netto = Brutto\nA 7 % 0,40 5,69 6,09\n11.12.26 18:03 0815"
    r = pg.evaluate("t => bonParsen(t)", LIDL)
    summe_pos = round(sum(x["preis"] for x in r["positionen"]), 2)
    pruefe("Bon: keine MwSt- und Zahlungszeilen als Artikel", len(r["positionen"]) == 4, str([x["bon"] for x in r["positionen"]]))
    pruefe("Bon: Summe = Artikel + Pfand + Rabatte", abs(r["summe"] - summe_pos - r["pfand"] - r["rabatt"]) < 0.01, f'{r["summe"]} / {summe_pos} / {r["pfand"]} / {r["rabatt"]}')
    pruefe("Bon: Rabatt ändert den Artikelpreis nicht", any(x["bon"] == "Butter" and x["preis"] == 2.29 for x in r["positionen"]), str(r["positionen"]))
    pruefe("Bon: Datum mit zweistelligem Jahr", r["datum"] == "2026-12-11", r["datum"])
    ALDI = "ALDI\nSpeisequark 1,78 A\n  2 x 0,89\nGegeben 5,00\nTomaten\n1,026 kg x 1,99 EUR/kg 2,04 A\nSumme 3,82\nRückgeld 1,18"
    r = pg.evaluate("t => bonParsen(t)", ALDI)
    pruefe("Bon: Mengen- und Gewichtszeilen nicht doppelt", [x["bon"] for x in r["positionen"]] == ["Speisequark", "Tomaten"], str(r["positionen"]))
    r = pg.evaluate("t => bonParsen(t)", "Coupon gültig bis 31.12.2026\nWare 1,00 A\nSUMME 1,00\n09.12.2026 12:01")
    pruefe("Bon: Datum mit Uhrzeit statt Coupon-Datum", r["datum"] == "2026-12-09", r["datum"])
    r = pg.evaluate("t => bonParsen(t)", "Ware 1,00 A\n99.99.2026")
    pruefe("Bon: ungültiges Datum wird nicht übernommen", r["datumErkannt"] is False, r["datum"])

    # --- v166: Preis in der Auswahl erst nach zwei gleichen Bons ---
    r = pg.evaluate("""() => { S.preise['Prüfartikel'] = [{datum:'2026-11-01', preis:1, bon:'P'}, {datum:'2026-11-08', preis:1.2, bon:'P'}];
      const eins = letzterPreisVon('Prüfartikel'); S.preise['Prüfartikel'].push({datum:'2026-11-15', preis:1.2, bon:'P'});
      const zwei = letzterPreisVon('Prüfartikel'); const pf = preisPfeil('Prüfartikel'); delete S.preise['Prüfartikel']; return [eins, zwei, pf]; }""")
    pruefe("Preis: ein abweichender Bon ändert die Auswahl nicht", r[0] == 1, str(r[0]))
    pruefe("Preis: zwei gleiche Bons ändern die Auswahl", r[1] == 1.2 and "20 %" in r[2], str(r))

    # --- v166: Grundpreis mit Mengenfaktor ---
    gp = pg.evaluate("() => grundpreisText('Cola 6x0,33l', 1.98)")
    pruefe("Grundpreis mit Faktor (6x0,33l)", "1,00" in gp and "/l" in gp, gp.strip())

    # --- v166: Regal-Erkennung ---
    regale = pg.evaluate("() => ['Zitronensaft','Weintrauben hell','Fleischsalat','Tomatenmark','Eistee Pfirsich','Tofu natur','TK Spinat','Champignons braun'].map(erkenneRegal)")
    pruefe("Regal-Erkennung typischer Fehlfälle", regale == ['Getränke', 'Obst', 'Käse & Aufschnitt', 'Trockenware', 'Getränke', 'Milchprodukte', 'Tiefkühl', 'Gemüse'], str(regale))

    # --- v166: Sicherheit und Standort ---
    inj = pg.evaluate("""() => { const d = sicherungBereinigen({ katalog: [], einkaeufe: [], artikel: [{ id: 'x', name: 'A', anzahl: '<img id=inj1>', letzterPreis: '"><img id=inj2>' }] });
      return [d.artikel[0].anzahl, d.artikel[0].letzterPreis]; }""")
    pruefe("Import: Anzahl und Preis nur als Zahl", inj == [1, None], str(inj))
    pg.evaluate("() => { S.standort = { plz: '79211' }; save(); }")
    pg.reload(); pg.wait_for_timeout(3000)
    plz = pg.evaluate("() => S.standort && S.standort.plz")
    pruefe("PLZ bleibt nach Neuladen erhalten", plz == "79211", str(plz))
    pruefe("Keine Seitenfehler in den neuen Prüfungen", not fehler, "; ".join(fehler[:2]))

    # --- v167: Rückmeldungen des Testers ---
    BON = "LIDL\nMilch 3,5% 1l 1,09 A\nBananen\n0,512 kg x 2,99 EUR/kg 1,53 A\nJoghurt Natur 500g\n2 x 0,79 1,58 A\nRabatt 20% -0,44\nPfand 0,25 EUR 0,25 A\nzu zahlen 4,01\nKartenzahlung 4,01\nA 7% 0,26 3,75 4,01\n05.12.26 14:32"
    r = pg.evaluate("t => bonParsen(t)", BON)
    namen = [x["bon"] for x in r["positionen"]]
    summe_pos = round(sum(x["preis"] for x in r["positionen"]), 2)
    pruefe("Bon: '2 x 0,79' unter Namen ohne Preis", any(n.startswith("Joghurt") for n in namen) and "Bananen" in namen, str(r["positionen"]))
    pruefe("Bon: Summe mit Pfand und Rabatt stimmt", abs(summe_pos + r["pfand"] + r["rabatt"] - 4.01) < 0.005, f"{summe_pos} + {r['pfand']} + {r['rabatt']}")
    pruefe("Bon: Kilopreis gespeichert", any(x["bon"] == "Bananen" and x.get("kgPreis") == 2.99 for x in r["positionen"]), str(r["positionen"]))
    z = pg.evaluate("() => ['Gouda jung 400g','Milch 3,5% 1l','Rinderhackfleisch','Kräuterbutter'].map(n => bonNameFuer(n, S.katalog, {}))")
    pruefe("Bon-Zuordnung nimmt den genauesten Artikel", z == ["Gouda", "Milch 3,5 %", "Hackfleisch", "Butter"], str(z))
    pg.evaluate("""() => { S.aktiv = true; S.artikel = []; S.ui.tab = 'liste'; zuKatalog('Testkäse R3'); const k = S.katalog.find(x => x.name === 'Testkäse R3');
      zuListe(k.name, k.regal); renderAll(); haken(S.artikel[0].id); }""")
    pg.wait_for_timeout(200)
    pruefe("Preisfeld beim Abhaken ohne Preis", pg.evaluate("() => !!document.querySelector('#listen [data-preis-input]')"))

    # --- v168: Entscheidungen vom 11.12. ---
    pg.evaluate("() => { S.aktiv = false; S.artikel = []; const k = S.katalog.find(x => x.name === 'Banane'); zuListe(k.name, k.regal); S.ui.tab = 'liste'; save(); renderAll(); }")
    pruefe("Angetippter Artikel steht sofort auf der Liste", pg.evaluate("() => S.aktiv && document.querySelectorAll('#listen [data-row]').length >= 1"))
    r = pg.evaluate("""() => { const vorher = S.einkaeufe.length; S.artikel = []; const k = S.katalog.find(x => x.name === 'Butter'); zuListe(k.name, k.regal); S.artikel[0].erledigt = true; abschliessen();
      const nachAbschluss = S.einkaeufe.length;
      document.getElementById('bonText').value = 'Butter 2,29 A\\nzu zahlen 2,29\\n' + heute().split('-').reverse().join('.') + ' 10:00';
      document.getElementById('bonPruefen').click(); document.getElementById('bonUebernehmen').click();
      return [vorher, nachAbschluss, S.einkaeufe.length, S.einkaeufe[S.einkaeufe.length - 1].summe]; }""")
    pruefe("Bon ersetzt den abgeschlossenen Einkauf", r[1] == r[0] + 1 and r[2] == r[0] + 1 and r[3] == 2.29, str(r))
    kat = pg.evaluate("() => ['Birnen','Kiwi gold','Brokkoli Grün','gewürfelt schicken'].map(n => S.katalog.some(k => k.name === n)).concat([(S.katalog.find(k => k.name === 'Frischkäse') || {}).regal, (S.katalog.find(k => k.name === 'Chips') || {}).regal])")
    pruefe("Doppelte zusammengeführt, Regale angepasst", kat == [False, False, False, False, "Milchprodukte", "Snacks"], str(kat))
    pruefe("Standort-Knopf entfernt", pg.evaluate("() => !document.querySelector('[data-gps]')"))

    # --- v169: neue Funktionen ---
    pruefe("Laden aus dem Bon-Text erkannt", pg.evaluate("() => bonParsen('REWE Markt GmbH\\nButter 2,29 B\\nSUMME EUR 2,29').laden") == "Rewe")
    pruefe("Kein Laden ohne bekannten Namen", pg.evaluate("() => bonParsen('Markt\\nButter 2,29 B').laden") is None)
    r = pg.evaluate("""() => [angebotGueltig({preis:1, datum:'2026-01-01', bis:'2099-12-31'}), angebotGueltig({preis:1, datum:'2026-01-01', bis:'2026-01-02'}), angebotGueltig({preis:1, datum: heute()})]""")
    pruefe("Angebot: gültig bis wird beachtet", r == [True, False, True], str(r))
    r = pg.evaluate("() => { const alt = S.aldiRegion; S.aldiRegion = 'nord'; const n = prospektLink('Aldi'); S.aldiRegion = 'sued'; const s2 = prospektLink('Aldi'); S.aldiRegion = alt; return [n, s2]; }")
    pruefe("Aldi Nord / Süd Prospekt-Link", "aldi-nord" in r[0] and "aldi-sued" in r[1], str(r))
    pruefe("Bildschirm-an-Funktion ohne Fehler", pg.evaluate("() => { S.laden = 'Lidl'; renderAll(); S.laden = null; renderAll(); return typeof wachHalten === 'function'; }"))

    # --- v170: weitere neue Funktionen ---
    r = pg.evaluate("""() => { const alt = S.einkaeufe; const tag = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
      S.einkaeufe = [30, 20, 10].map((n, i) => ({ id: 'rt' + i, datum: tag(n), positionen: [{ name: 'Butter', preis: 2 }] })); S.artikel = [];
      const rh = kaufRhythmus('Butter'); const f = baldFaellig().map(x => x.name); S.einkaeufe = alt; return [rh, f.includes('Butter')]; }""")
    pruefe("Bald fällig nach Kaufrhythmus", r[0] == {"abstand": 10, "seit": 10} and r[1], str(r))
    r = pg.evaluate("""() => { const alt = S.filialPreise; S.filialPreise = { Butter: { Lidl: { preis: 2.29, datum: heute() }, Aldi: { preis: 1.99, datum: heute() } } };
      const g = guenstigerAnderswo('Butter', 'Lidl'); S.filialPreise = alt; return g; }""")
    pruefe("Günstigerer Laden erkannt", r and r["laden"] == "Aldi" and abs(r["ersparnis"] - 0.30) < 0.001, str(r))
    r = pg.evaluate("""() => { const alt = S.preise; const tag = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
      S.preise = { A: [{ datum: tag(120), preis: 1 }, { datum: tag(5), preis: 1.1 }], B: [{ datum: tag(100), preis: 2 }, { datum: tag(3), preis: 2.2 }], C: [{ datum: tag(95), preis: 1 }, { datum: tag(1), preis: 1.1 }] };
      const t = teuerung(90); S.preise = alt; return t; }""")
    pruefe("Persönliche Teuerung (+10 %)", r["n"] == 3 and abs(r["prozent"] - 10) < 0.01, str(r))
    r = pg.evaluate("() => { S.artikel = []; const r = sprachTextVerarbeiten('Butter, Bananen und Quatschwort'); return [r.dazu, r.unbekannt]; }")
    pruefe("Spracheingabe zerlegt und ordnet zu", r == [["Butter", "Banane"], ["Quatschwort"]], str(r))

    # --- v171: Prozentfeld über dem Preis, Preisliste eingeklappt ---
    r = pg.evaluate("""() => { S.ui.tab = 'check'; S.preise['Butter'] = [{datum:'2026-11-01',preis:2.0,bon:'B'},{datum:'2026-11-10',preis:2.29,bon:'B'},{datum:'2026-11-20',preis:2.29,bon:'B'}]; renderAll();
      const f = document.getElementById('auswahlSuche'); f.value = 'Butter'; f.dispatchEvent(new Event('input', { bubbles: true }));
      const pr = document.querySelector('.kat-zeile .kat-prozent'); if (!pr) return null; const row = pr.closest('.kat-zeile').getBoundingClientRect(); const p = pr.parentElement.getBoundingClientRect(); const q = pr.getBoundingClientRect();
      return [Math.round(q.top - row.top), Math.round(row.bottom - p.bottom)]; }""")
    pruefe("Prozentfeld über dem Preis, gleicher Abstand oben wie unten", r is not None and abs(r[0] - r[1]) <= 1, str(r))
    r = pg.evaluate("""() => { S.ui.tab = 'preise'; uiPreisAuf = null; renderPreise(); const zu = document.querySelectorAll('#preisliste tr').length;
      const z = document.querySelector('#preisliste [data-preis-art]'); z.click(); const auf = document.querySelectorAll('#preisliste tr').length; return [zu, auf]; }""")
    pruefe("Preisliste eingeklappt, öffnet beim Antippen", r[1] > r[0], str(r))

    # --- v172: Bilder nach Umbenennen/Zusammenführen ---
    r = pg.evaluate("() => [FOTO({name:'Kiwi'}), FOTO({name:'Kiwi gold'}), FOTO({name:'Brokkoli'}), FOTO({name:'Brokkoli Grün'})]")
    pruefe("Kiwi und Brokkoli behalten das schärfere Bild", bool(r[0]) and r[0] == r[1] and r[2] == r[3], str(r))
    BILD = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q=="
    pg.evaluate("b => { S.eigeneFotos = Object.assign({}, S.eigeneFotos, { 'Limetten': b }); save(); }", BILD)
    pg.reload(); pg.wait_for_timeout(3000)
    r = pg.evaluate("b => [FOTO({name:'Limette'}) === b, !(S.eigeneFotos || {}).hasOwnProperty('Limetten')]", BILD)
    pruefe("Eigenes Foto wandert beim Umbenennen mit", r == [True, True], str(r))

    # --- v173: Neuer Nutzer ohne fremde Einkäufe, mit Katalog, Startpreisen und Vorauswahl ---
    r = pg.evaluate("() => S.katalog.filter(k => !FOTO(k) && !/^Test/.test(k.name)).map(k => k.name)")
    pruefe("v174: Jeder Katalog-Artikel hat ein Bild", r == [], str(r))
    r = pg.evaluate("""async b => { const f0 = window.fetch; const bin = Uint8Array.from(atob(b.split(',')[1]), c => c.charCodeAt(0)); window.fetch = async () => new Response(new Blob([bin], { type: 'image/jpeg' }));
      S.einkaeufe.push({ id: 'tbf', datum: '2026-12-01', positionen: [], bonFoto: BON_FOTO_0412 }); const n = await bonFotosEinbetten(); window.fetch = f0;
      const e = S.einkaeufe.find(x => x.id === 'tbf'); const ok = e.bonFoto.startsWith('data:image/jpeg'); S.einkaeufe = S.einkaeufe.filter(x => x.id !== 'tbf'); save(); return [n >= 1, ok]; }""", BILD)
    pruefe("v175: Bon-Foto wird ins Gerät übernommen", r == [True, True], str(r))
    pg.evaluate("() => { ['Banane','Birne','Ei'].forEach(n => { S.katalog = S.katalog.filter(k => k.name !== n); S.geloescht = (S.geloescht || []).concat([n]); }); save(); }")
    pg.reload(); pg.wait_for_timeout(3000)
    r = pg.evaluate("() => ['Banane','Birne','Ei'].filter(n => S.katalog.some(k => k.name === n))")
    pruefe("v177: Gelöschte umbenannte Artikel bleiben gelöscht", r == [], str(r))
    r = pg.evaluate("""() => { S.artikel = []; S.ui.tab = 'liste'; const m = S.katalog.find(k => k.name === 'Milch'); zuListe(m.name, m.regal); save(); renderAll();
      const a = S.artikel[0]; const vorher = a.name; const sichtbar = !!document.querySelector('[data-act="sorte"]');
      const imKatalogVersteckt = !document.querySelector('#checkliste [data-kat="' + (S.katalog.find(k => k.name === 'Milch 3,5 %') || {}).id + '"]');
      sorteWechseln(a.id); return [vorher, S.artikel[0].name, sichtbar, imKatalogVersteckt]; }""")
    pruefe("v180: Milch-Sorte per Feld umschalten", r == ["Milch 1,5 %", "Milch 3,5 %", True, True], str(r))
    pg.reload(); pg.wait_for_timeout(3000)
    r = pg.evaluate("() => { S.artikel = []; const m = S.katalog.find(k => k.name === 'Milch'); zuListe(m.name, m.regal); return S.artikel[0].name; }")
    pruefe("v180: Zuletzt gewählte Sorte wird übernommen", r == "Milch 3,5 %", str(r))
    r = pg.evaluate("""() => { S.artikel = []; ['Joghurt','Öl'].forEach(n => { const k = S.katalog.find(x => x.name === n); zuListe(k.name, k.regal); }); renderAll();
      const namen = [...document.querySelectorAll('#listen .row .name b')].map(b => b.textContent); return [S.artikel.map(a => a.name), namen.includes('Joghurt natur')]; }""")
    pruefe("v181: Joghurt und Öl mit Sorten, voller Name auf der Liste", r == [["Joghurt natur", "Rapsöl"], True] or r == [["Rapsöl", "Joghurt natur"], True], str(r))
    pg.evaluate("() => localStorage.clear()"); pg.reload(); pg.wait_for_timeout(3000)
    r = pg.evaluate("() => ['Bananen','Zitronen','Äpfel','Eier','Kekse'].filter(n => S.katalog.some(k => k.name === n)).concat(['Banane','Zitrone','Apfel','Ei','Keks'].filter(n => !S.katalog.some(k => k.name === n)))")
    pruefe("v176: Namen in Einzahl", r == [], str(r))
    r = pg.evaluate("() => [['Apfel Braeburn','Lachs (4 Portionen)','Joghurt Natur','Gouda mittelreif'].filter(n => S.katalog.some(k => k.name === n)), (S.preise['Gouda'] || []).length > 0]")
    pruefe("v179: Sorten unter Grundartikel, Preise wandern mit", r == [[], True], str(r))
    r = pg.evaluate("() => [S.einkaeufe.length, S.katalog.length > 200, letzterPreisVon('Banane') > 0, Object.keys(S.preise).length > 40, vorwahlKandidaten().length >= 8, JSON.stringify(S.einkaeufe).includes('bon2026')]")
    pruefe("Neuer Nutzer: keine Einkäufe, voller Katalog, Startpreise, Vorauswahl", r == [0, True, True, True, True, False], str(r))

    b.close()

sw = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "sw.js"), encoding="utf8").read()
pruefe("v178: Bilder-Cache bleibt bei neuer Version", "k !== BILDER" in sw and "caches.open(BILDER)" in sw)

print(f"\n{sum(ergebnis)} von {len(ergebnis)} Prüfungen bestanden")
sys.exit(0 if all(ergebnis) else 1)
