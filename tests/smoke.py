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

    b.close()

print(f"\n{sum(ergebnis)} von {len(ergebnis)} Prüfungen bestanden")
sys.exit(0 if all(ergebnis) else 1)
