# Team-Ergebnis: Prüfung der Einkaufsreihe (Stand v152)

Dieses Dokument fasst die Berichte aller Agenten zusammen und markiert, was im Code
bestätigt wurde. Es ist nur ein Vorschlag. Umgesetzt wird nichts ohne Freigabe.

Legende: **bestätigt** = im Code bzw. im Test nachgeprüft. **offen** = noch nicht geprüft.

## 1. Fehler mit Auswirkung für die Nutzerin/den Nutzer

| # | Befund | Status | Stelle | Schwere |
|---|--------|--------|--------|---------|
| F1 | Datum „heute“ wird in UTC berechnet. Nach Mitternacht (Deutschland) steht der falsche Tag im Eintrag. | bestätigt | app.js:242 | mittel |
| F2 | Übersicht zeigt nur Einträge, deren ID mit „bon“ beginnt. Andere Einkäufe verschwinden aus der Übersicht. | bestätigt | app.js:552 | mittel |
| F3 | Karte „Neu auf die Liste“ (`#hinzu-karte`) wird immer ausgeblendet. Freies Anlegen über das Feld ist nicht bedienbar. | bestätigt | app.js:780 | mittel (ob gewollt, ist offen) |
| F4 | Speichern schluckt Fehler still. Bei vollem Speicher gehen Änderungen beim Neuladen verloren, ohne Hinweis. | bestätigt (aus Code gelesen) | app.js:191 | hoch |
| F5 | Sicherung enthält `eigeneFotos` nicht. Eigene Artikelfotos gehen beim Wiederherstellen verloren. | bestätigt | app.js:877–879 | mittel |
| F6 | Ein Einkauf ohne Datum in einer Sicherung lässt die Übersicht beim Start abbrechen. | bestätigt durch Test (Agent 4) | app.js:552 | mittel |
| F7 | Service Worker: Ohne Erhöhung von `CACHE` bleibt die alte `app.js` aktiv. | bestätigt durch Test (Agent 4) | sw.js | hoch für Updates |
| F8 | Versionsanzeige „2026-12-01 · Bon vom 1.12.“ passt nicht zum aktuellen Stand. | bestätigt | index.html:64 | niedrig |

## 2. Sicherheit

| # | Befund | Status | Schwere |
|---|--------|--------|---------|
| S1 | Artikel-IDs, Fotopfade und Bon-Fotos werden ohne `esc()` in HTML-Attribute gesetzt (Zeilen 370–583). | bestätigt im Code; Ausnutzung getestet mit manipulierter Sicherungsdatei | mittel |
| S2 | Import der Sicherungsdatei prüft die Typen nicht. | bestätigt | mittel |

Einordnung: Die Angriffsfläche ist klein, weil die Daten nur lokal liegen und eine
manipulierte Datei aktiv eingelesen werden muss. Trotzdem sollte es vor einer Veröffentlichung
behoben werden. Die Fehlerquelle liegt in der Übergabe, nicht im Anzeigen.

## 3. Technik und Architektur

- Dateien: index.html 11 KB, app.js 166 KB, style.css 110 KB. Keine externen Bibliotheken.
- Bilder: 532 Dateien, 7,6 MB, alle vorhanden.
- Speicher: Chromium erlaubt etwa 5,2 Mio. Zeichen. Bei 500 Bons braucht `renderAll()` knapp 4 s (gemessen mit synthetischen Daten, nicht auf dem Handy).
- Eigene Fotos werden als Base64 im Speicher abgelegt. Bei Handyfotos ist das eine Grenze, die noch nicht gemessen ist.
- Gemeinsame Liste (Firebase) ist inaktiv (`dbRef` ist null). Entweder aktivieren oder den Code entfernen.
- Der große Umbau (app.js nach Ansichten aufteilen) lohnt sich erst nach F1 bis F7.

## 4. Gestaltung

- Reiterleiste im Dunkelmodus: Kontrast der Schrift muss am Gerät geprüft werden, bevor es als Fehler gilt. **offen**
- Touch-Ziele unter 44 px: Konflikt mit deinem Wunsch nach kleineren Icons. **Entscheidung nötig**
- Schriftgrößen sind nicht einheitlich. Berechtigt, aber nicht dringend. **offen**
- 457 `!important`-Regeln in style.css. Ursache vieler bisheriger Darstellungsfehler. Ein Aufräumen wäre ein eigener Schritt mit Bildvergleich.

## 5. Sortiment, Preise und Auswertung

- Günstigster Laden je Artikel (Vorschlag aus Innovation): machbar, braucht Mengen- und Preisdaten je Laden. **offen**
- Pfand- und Summenprüfung beim Import: sinnvoll, weil Pfand und Rabatte nicht in den Positionen stehen. **Teilweise bestätigt**, die genaue Stelle für Pfand (Zeile 148) ist noch offen.
- Preisverlauf: Die Reihenfolge der Varianten und die Behandlung von Abzügen (Agent 7) sind **offen**.
- Regal-Zuordnung und Synonyme (Agent 5): einzelne Fehlzuordnungen möglich. **offen**
- Startliste ohne Artikelnummern und Händler. Open Food Facts ist eine mögliche Quelle (ODbL, Namensnennung nötig).

## 6. Recht und Quellen

- Prospekte nicht automatisch laden. Die Portale verbieten das in ihren Bedingungen. Der aktuelle Stand (Link-Knöpfe) ist ok.
- Quellen aus den Marktberichten (z. B. Flipp 2015, Bring 2018) sind alt und nur als Hintergrund zu nutzen.

## 7. Priorisierte Vorschläge

**Sofort (Fehler mit Datenverlust oder falscher Anzeige)**
1. F4: Speichern-Fehler anzeigen.
2. F5: eigene Fotos in die Sicherung aufnehmen.
3. F1 und F2: Datum lokal und Übersicht für alle Einträge.
4. F7: Cache-Version bei jeder Änderung erhöhen.
5. F6: Import prüft Datum und Positionen.
6. S1 und S2: Ausgabe escapen, Import validieren.

**Danach**
7. F3: Entscheidung, ob „Neu auf die Liste“ bleibt.
8. Kontrast Dunkelmodus am Handy prüfen.
9. Aufteilen von app.js und Aufräumen von style.css.

**Später**
10. Gemeinsame Liste (braucht deine Firebase-Konfiguration).
11. Günstigster Laden, Statistik, Erinnerungen, Barcode.

## 8. Fragen an dich

1. Soll „Neu auf die Liste“ sichtbar bleiben (F3)?
2. Sind 44 px Mindestgröße für Icons am Handy wichtig, oder sollen die Icons klein bleiben?
3. Soll die gemeinsame Liste gebaut werden? Dann brauche ich deine Firebase-Konfiguration.
4. Sollen Snacks und Kinderpunsch angelegt werden?
5. Welche der Punkte 1 bis 6 sollen als Nächstes umgesetzt werden?

## 9. Nicht geprüft

- Alle Tests liefen im Browser auf Linux, nicht auf einem Telefon.
- Messungen mit synthetischen Daten. Echte Datenmengen sind noch nicht getestet.
- Die Synonymliste und die Regal-Zuordnung wurden nur stichprobenartig geprüft.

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
