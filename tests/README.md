# Tests

Die Testsuite prüft die App im echten Browser. Sie nutzt Chromium über Playwright und emuliert ein iPhone 13. Sie braucht keinen Build und keine Abhängigkeiten im Repo.

## Starten

```sh
npm test                       # = node --test tests/   (alle Dateien nacheinander in einem Prozess, etwa 20–25 s)
node --test tests/*.test.js    # alle Dateien parallel in eigenen Prozessen (etwa 15 s)
node --test tests/liste.test.js            # nur ein Bereich
TESTS=liste,preise node --test tests/      # mehrere Bereiche über index.js
node --test --test-name-pattern="Abschluss" tests/   # einzelne Tests nach Namen
```

Voraussetzungen:
- Node 20 oder neuer.
- Playwright mit Chromium. `require('playwright')` muss funktionieren, zum Beispiel über eine globale Installation mit `NODE_PATH`: `npm i -g playwright && npx playwright install chromium`.
- `git`, und die Historie muss Commit `3b07909` enthalten. Das braucht nur der Migrationstest.

## Aufbau

| Datei | Bereich |
|---|---|
| `helfer.js` | Statischer Server (`http`, freier Port, ohne Cache), Browser je Datei, frischer Kontext je Test (iPhone 13, Service Worker blockiert), Sammeln der Seiten- und Konsolenfehler, Warte-Helfer |
| `index.js` | Einstieg für `node --test tests/`. Lädt alle `*.test.js`, jede Datei als eigenen Block |
| `start.test.js` | Erster Start ohne Fehler, Startbild verschwindet, alle Reiter öffnen, Neuladen |
| `auswahl.test.js` | Kachel antippen und Haken setzen, Rückgängig, Laden automatisch, Sorten aufklappen und wählen, Suche „gala“, Stift |
| `liste.test.js` | Sorte ändern, −/+, Abhaken und Preis im Korb, Abschluss mit Preis und ohne Preis („Preis fehlt“, „Preise eintragen“), Einkauf abbrechen mit Rückgängig, Laden wechseln, Ladenkarte |
| `preise.test.js` | Eine Zeile je Artikel (Sorten laufen unter dem Grundartikel), Verlauf aufklappen |
| `uebersicht.test.js` | Summen für Woche, Monat und Gesamt stimmen mit der Summe der Einkäufe überein (in Node nachgerechnet), Regalsumme einer Woche |
| `persistenz.test.js` | Nach dem Neuladen bleiben `ladenAuto`, `standort` (PLZ), `sortenAus` und `sortenBasis` erhalten. Alles wird über die Oberfläche gesetzt. Dazu `typSauber` |
| `migration.test.js` | Die Dateien von v165 (`git show 3b07909:…`) kommen in ein Temp-Verzeichnis, dort werden Daten angelegt. Danach schaltet der Server auf das Repo um, die Seite wird dreimal neu geladen, und es darf nichts verloren gehen |
| `tastatur.test.js` | Tab erreicht Ladenkarte, Listenzeile, Kachel und Stift. Enter und Leertaste lösen aus, Escape schließt |
| `theme.test.js` | Hell, dunkel und „wie Gerät“ ohne Fehler. Die feste Wahl bleibt nach dem Neuladen, „wie Gerät“ folgt dem System |
| `funktionen.test.js` | v177: Preis-Hinweis, Weg im Laden („Als Nächstes“), Pfand, Bon einfügen, Teuerung, Wischen auf Zeilen und zwischen Reitern (Touch über CDP), Liste teilen per Link, Migration v176 → v177 |

## Regeln für neue Tests

- Jeder Test öffnet mit `u.neueSeite()` einen eigenen Kontext. Er hat leeren Speicher, und am Ende steht `await p.ctx.close()`.
- Keine festen Wartezeiten. Gewartet wird mit `warte(p, fn, arg)` (pollt in der Seite), `locator.waitFor()` oder `bisOk(...)`.
- Die Oberfläche wird mit echten Klicks und Tasten bedient. `p.evaluate` ist nur für den Ausgangszustand und zum Ablesen von `S` gedacht.
- Am Ende jedes Tests steht `assert.deepEqual(p.fehler, [])`, also keine Seiten- oder Konsolenfehler.
- Neue Dateien heißen `<bereich>.test.js`. `index.js` findet sie von selbst.

`smoke.py` ist der ältere Python-Smoke-Test (`python3 tests/smoke.py index.html`). Er braucht Python-Playwright und prüft zum Teil Funktionen, die laut Prüfbericht wegfallen sollen, etwa `grundpreisText`.
