# Fehlerliste mit Priorität (Stand v152, nach Gegenprüfung)

Grundlage: docs/TEAM-ERGEBNIS.md und die Berichte der Gegenprüfung (Code, Sicherheit, Preise, Produkte, Gestaltung, Tester).
Status: **bestätigt** = im Code und/oder im Test nachgewiesen. **offen** = nur gelesen oder widersprüchlich.

## Priorität 1: Datenverlust oder falsche Daten

| ID | Fehler | Status | Stelle | Lösung |
|----|--------|--------|--------|--------|
| P1-1 | Sicherung enthält nicht alle Daten (Budget, Listen, Filialpreise, Zuordnungen, Regale, Reihenfolge je Laden, eigene Fotos fehlen) | bestätigt | app.js:878–879, 905–908 | Alle persistenten Felder außer `ui` exportieren; eine gemeinsame Wiederherstellungsfunktion |
| P1-2 | Speichern schluckt Fehler still (voller Speicher → Änderungen gehen verloren) | bestätigt | app.js:191 | Warnung anzeigen, bei Fehler nicht stillschweigend verwerfen |
| P1-3 | Gelöschter Bon 08.12. kehrt beim Start zurück | bestätigt | app.js:141–145 (katalogErgaenzen) | Kennung „importiert“ setzen, wie bei BONS_2026 |
| P1-4 | Doppelte Weichkäse-Zeile (6,99 € zweimal) im Bon 04.12. | bestätigt (Daten) | app.js:24 und :104 | Eine Zeile entfernen, nach Bestätigung durch dich |
| P1-5 | Preise des Bons 08.12. fehlen in der Preisliste | bestätigt | app.js:140–143 | Preise beim Import mitschreiben |
| P1-6 | Bon-Summe wird nicht geprüft; 04.12. (53,15 €) und 08.12. (86,77 € gegen 91,14 €) nicht erklärt | bestätigt | app.js:1109, 1146 ff. | Differenz vor dem Übernehmen anzeigen; Rabatt- und Pfandzeilen verrechnen |

## Priorität 2: Falsche Anzeige oder Ablauf

| ID | Fehler | Status | Stelle | Lösung |
|----|--------|--------|--------|--------|
| P2-1 | Datum „heute“ in UTC (0–1 Uhr deutscher Zeit falsches Datum) | bestätigt (Test: 00:30 → 10.12.) | app.js:242 | Lokales Datum bilden |
| P2-2 | Übersicht zeigt nur Einkäufe mit ID „bon…“ | bestätigt | app.js:552; Abschluss app.js:621 | Präfix setzen, Filter auf alle datierten Einkäufe |
| P2-3 | Übersicht bricht ab bei Einkauf ohne Datum (localeCompare) | bestätigt (Test) | app.js:552 | Import prüft Datum und Positionen |
| P2-4 | Letzter Preis nach Eingabereihenfolge, nicht nach Datum | bestätigt | app.js:364, 511, 680 | Nach Datum sortieren |
| P2-5 | Wochenschlüssel nicht ISO (Sonntag, Jahreswechsel) | bestätigt | app.js:544 | ISO-Woche über den Donnerstag |
| P2-6 | Budget rechnet Montagswochen, Übersicht anders | bestätigt | app.js:1161, 544 | Eine gemeinsame Wochenfunktion |
| P2-7 | Grundpreis bei „6x0,33l“ falsch (Faktor 6 ignoriert) | bestätigt | app.js:492 | Mengenfaktor berücksichtigen |
| P2-8 | Gewichtszeilen („kg x €/kg“) werden als eigener Artikel gelesen | bestätigt mit synthetischer Zeile; echter Bon offen | app.js:1113 | Zeilen mit kg/€/kg dem Artikel davor zuordnen |
| P2-9 | Mengen („2 ×“) werden beim Abschluss nicht mit der Anzahl multipliziert | offen (Einheit unklar) | app.js:620, 543 | Nach deiner Antwort zur Einheit |
| P2-10 | Datum im Bon wird ohne Prüfung übernommen (99.99.2026) | bestätigt | app.js:1103–1104 | Datum validieren |
| P2-11 | Zweiwochen-Blöcke nicht an Wochenbeginn ausgerichtet | bestätigt | app.js:597 | Von wochenStart() zählen |
| P2-12 | Karte „Neu auf die Liste“ immer ausgeblendet | bestätigt; Absicht offen | app.js:780 | Entscheidung von dir |
| P2-13 | Grundpreis-Anzeige praktisch nie sichtbar (kein Bon-Name mit Menge) | bestätigt | app.js:492 | Mengenangabe aus Artikelname oder Eingabe |

## Priorität 3: Sicherheit

| ID | Fehler | Status | Stelle | Lösung |
|----|--------|--------|--------|--------|
| P3-1 | Ausgabe ohne Schutz in HTML-Attributen (Attribut-Injektion getestet) | bestätigt | app.js:370, 372, 379, 452–461, 583 | `esc()` überall, bzw. `setAttribute` |
| P3-2 | Import ohne Typprüfung (Text wird als Zahl/Liste erwartet) | bestätigt (Test) | app.js:893–911 | Schema-Prüfung je Eintrag |
| P3-3 | Textfeld-Import ohne Bestätigung (Dateiimport hat eine) | bestätigt | app.js:911 | Gleiche Bestätigung wie beim Dateiimport |
| P3-4 | Service Worker speichert auch Fehlerseiten und fremde Antworten | bestätigt | sw.js | Nur `res.ok` und gleiche Herkunft cachen |
| P3-5 | Keine Content-Security-Policy | bestätigt | index.html | CSP mit `default-src 'self'` |
| P3-6 | Gemeinsame Liste würde Fotos und Standort senden (Firestore-Limit 1 MiB) | bestätigt (inaktiv) | app.js:190ff. | Vor Aktivierung Fotos und Standort ausnehmen |

## Priorität 4: Cache, Gestaltung, Pflege

| ID | Fehler | Status | Stelle | Lösung |
|----|--------|--------|--------|--------|
| P4-1 | Cache bleibt alt, solange CACHE nicht erhöht wird | bestätigt (Test) | sw.js | Version bei jeder Änderung erhöhen; Build-Schritt |
| P4-2 | Versionstext stimmt nicht („Bon vom 1.12.“) | bestätigt | index.html:64 | Aus Konstante übernehmen |
| P4-3 | Sicherung schreibt fest `version: 150` | bestätigt | app.js:879 | Konstante |
| P4-4 | Reiter ohne Beschriftung für Screenreader | bestätigt | index.html:71 | `aria-label` |
| P4-5 | Touch-Ziele 20–28 px (Konflikt mit Wunsch nach kleinen Icons) | bestätigt; Entscheidung offen | style.css | Unsichtbare 44-px-Trefferfläche |
| P4-6 | Schriftgrößen ~20 Werte, 10 px zu klein | bestätigt | style.css:497 | Skala 11/13/15/17 px |
| P4-7 | 457 `!important`-Regeln, 13 nie greifende Blöcke | bestätigt | style.css | Tote Blöcke zuerst entfernen |
| P4-8 | Reiter-Beschriftung am Handy wird je nach Regel ausgeblendet | offen (am Gerät prüfen) | style.css:199, 215, 258, 292 | Prüfung am Handy |
| P4-9 | Dunkelmodus-Kontrast Reiter | widerlegt laut Code (ca. 8:1); Gerät offen | style.css:168 | Am Handy prüfen |

## Priorität 5: Sortiment und Synonyme

| ID | Fehler | Status | Stelle | Lösung |
|----|--------|--------|--------|--------|
| P5-1 | Fleischsalat, Zitronensaft, Tomatenmark landen bei Obst | bestätigt (Code) | app.js:225 | Regel-Reihenfolge, ganze Wörter |
| P5-2 | Weintrauben bei Getränken | bestätigt (Code) | app.js:233 | „trauben“ in Obst-Liste |
| P5-3 | Frischkäse uneinheitlich (Käse oder Milchprodukte) | bestätigt | app.js:239, :22 | Vereinheitlichen |
| P5-4 | Tofu als Trockenware | bestätigt | app.js:22 | In Kühlbereich |
| P5-5 | Thunfisch und Müsli doppelt eingetragen | bestätigt | app.js:21–22 | Zusammenführen |
| P5-6 | „Passierte Tomat.“ wird als Tomaten erkannt | bestätigt | app.js:34 | Ganze Wörter, Mindestlänge |
| P5-7 | Gelöschter Zahnstocher kommt zurück (Umbenennung) | wahrscheinlich, nicht getestet | app.js:176 | Umbenennung vor dem Auffüllen |
| P5-8 | Startkatalog ohne Abdeckung (nur 190-Artikel-Vorschlag vorhanden) | offen | — | Entscheidung von dir |

## Offene Widersprüche (nicht entschieden)

1. **Summe 04.12.:** Positionen mit und ohne Pfand ergeben nicht 53,15 €. Welche Zeilen stehen auf dem Bon?
2. **Summe 08.12.:** 86,77 € oder 91,14 €?
3. **Weichkäse:** Ist „Weichkäse OGT“ gleich „weich käse türkische“?
4. **Mengen:** Gilt der Preis pro Stück oder pro Zeile?

## Nicht geprüft

- Echte Bons (nur synthetische Zeilen).
- Verhalten am Handy (Touch, Speichergrenzen, Dunkelmodus).
- Gemeinsame Liste (inaktiv).
- Große Datenmengen (500 Bons, Handyfotos).

## v173
- Neue Nutzer starten ohne fremde Einkäufe/Bons. Katalog, Startpreise pro Artikel und Start-Vorauswahl bleiben (bis 2 eigene Einkäufe).

## v174
- 45 fehlende Produktbilder mit KI (Figma) erzeugt und eingesetzt. Test: jeder Katalog-Artikel hat ein Bild.

## v175
- Bon-Fotos werden beim Start aus den öffentlichen Dateien ins Gerät übernommen. Danach können images/e3b7511acce2.jpg und images/a26b1d4b6201.jpg entfernt werden.

## v176
- Artikelnamen einheitlich in Einzahl (38 Umbenennungen, Preise/Fotos/Verlauf wandern mit).
- Alle bisherigen Einkäufe auf Laden Lidl gesetzt.
- Öffentliche Bon-Fotos entfernt (liegen jetzt nur auf dem Gerät).

## v177
- Fehler: Gelöschte Artikel kamen nach Neustart zurück, wenn sie umbenannt wurden (z. B. Banane, Birne, Ei). Behoben mit Test.

## v178
- Bilder bleiben bei neuen Versionen im Offline-Speicher (kein erneutes Laden von über 500 Bildern nach jedem Update).

## v179
- 12 Sorten/Größen unter dem Grundartikel zusammengefasst (Apfel Braeburn→Apfel, Lachs (4 Portionen)→Lachs, Gouda mittelreif→Gouda, Joghurt Natur→Joghurt, H-Milch 2x→H-Milch u. a.).
- Neue Nutzer: letzter bekannter Preis pro Artikel als Startpreis (über 40 Artikel statt 22).

## v180
- Sorten-Feld auf der Liste (Milch 1,5 % / 3,5 %), Sorten in der Auswahl unter dem Grundartikel, letzte Sorte wird gemerkt.

## v181
- Sorten-Gruppen Joghurt und Öl ergänzt; Liste zeigt vollen Produktnamen und Preis pro Sorte.
