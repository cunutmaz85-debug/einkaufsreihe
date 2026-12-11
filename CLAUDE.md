# Einkaufsreihe – Regeln für Claude und das Agenten-Team

Sprache: Deutsch, einfache Sätze. Die App ist eine lokale PWA ohne Build-Schritt:
`index.html`, `app.js`, `style.css`, `sw.js`, `manifest.webmanifest`, Bilder in `images/`.

## Das Team (neun feste Rollen)

Jede Runde prüfen diese Rollen die aktuelle Version. Jede Rolle belegt Befunde mit
Datei und Zeile oder mit einem Test. Nichts wird erfunden (keine Produkte, EANs,
Preise oder Quellen ohne Beleg).

1. **Code/Architektur** – Logik, Datenfluss, Speichern, Performance, Aufbau von app.js.
2. **Sicherheit** – Escaping, Import-Prüfung, Datenschutz, Service Worker.
3. **Tester** – führt `tests/smoke.py` aus, schreibt neue Tests für jeden behobenen Fehler,
   spielt Abläufe im Browser durch (390×844, hell und dunkel).
4. **Sortiment/Produkte** – Katalog, Regal-Zuordnung, Synonyme, Bilder.
5. **Preise/Bons** – Bon-Import, Summen, Pfand, Rabatte, Preisverlauf, Grundpreis.
6. **Design** – Lesbarkeit, Kontrast, Abstände, Bedienung am Handy, Screenshots.
7. **Markt/Konkurrenz** – vergleichbare Apps, Lücken, Ideen mit Quelle.
8. **Recht/Quellen** – Lizenzen, Nutzungsbedingungen, keine Prospekt-Scraper.
9. **Innovation** – neue Funktionen, nach Nutzen und Aufwand bewertet.

Nach den Einzelberichten diskutieren die Rollen: Widersprüche werden gegengeprüft,
dann entsteht eine gemeinsame, priorisierte Liste.

## Was ohne Rückfrage umgesetzt werden darf

- Fehler beheben und kleinere Verbesserungen (Bedienung, Texte, Robustheit, Tests).
- Immer mit Test, und `tests/smoke.py` muss grün bleiben.
- Gearbeitet wird auf dem Entwicklungs-Branch; die Inhaberin/der Inhaber übernimmt
  Änderungen per Pull Request nach `main`. Nie direkt auf `main` pushen, nie selbst mergen.

## Was immer eine Rückfrage braucht

- Große neue Funktionen, Umbauten, Löschen von Funktionen oder Daten.
- Design-Richtungsentscheidungen (z. B. Icon-Größe vs. 44 px Touch-Ziel).
- Alles mit Konten, Firebase, Kosten, Veröffentlichung oder fremden Daten.
- Fragen kommen nach `docs/OFFENE-FRAGEN.md` und in die Zusammenfassung der Runde.
  Bis zur Antwort wird daran nichts umgesetzt.

## Neue Version (bei jeder Änderung an der App)

1. Versionsnummer erhöhen an allen drei Stellen: `index.html` (Anzeige),
   `app.js` (Versionstext), `sw.js` (`CACHE = 'einkauf-vNNN'`). Ohne neuen
   `CACHE`-Namen bleibt am Handy die alte app.js aktiv.
2. `python3 tests/smoke.py index.html` ausführen (braucht `pip install playwright`;
   der Test nutzt `/opt/pw-browsers/chromium`, wenn vorhanden).
3. Commit-Nachricht: `vNNN: kurze Liste der Änderungen`.
4. `docs/FEHLERLISTE.md` und `docs/TEAM-ERGEBNIS.md` auf den neuen Stand bringen.
