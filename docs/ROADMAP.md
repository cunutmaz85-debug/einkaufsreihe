# Einkaufsreihe – Bestandsaufnahme und Roadmap

Stand: v149 (Branch `umzug-v148`). Alles unten ist aus dem Quellcode (`index.html`) oder aus Web-Recherche belegt. Unterscheidung:
**[vorhanden]** = im Code umgesetzt · **[teilweise]** = Ansatz vorhanden · **[fehlt]** = nicht vorhanden · **[Vorschlag]** = meine Idee.

## 1. Agenten-Organisation
Die neun Rollen aus dem Auftrag werden in dieser Sitzung nacheinander als Analyseschritte abgearbeitet. Es gibt keine dauerhaft laufenden Agenten. Ein Team, das in neuen Sitzungen gleich bleibt, braucht Regeldateien im Repository (CLAUDE.md), das ist ein eigener Schritt.

## 2. Entwicklungsstand (Bestandsaufnahme)

| Bereich | Status | Anmerkung |
|---|---|---|
| Einkaufsliste mit Laden-Karussell, Vorauswahl je Markt | [vorhanden] | Karten Lidl/Rewe/Edeka/Aldi/Allgemein, Abschluss mit Warenkorb |
| Reihenfolge je Markt lernen | [vorhanden] | `reiheProLaden`, sortiert nach gelernter Reihe |
| Produkte auswählen/anlegen (Auswahl-Reiter) | [vorhanden] | Suche + „als neuen Artikel anlegen“, Kategorien, Foto |
| Bon-Import (Text einfügen) | [vorhanden] | Summe „zu zahlen“, Dubletten-Erkennung (Datum + 60 % Überschneidung) |
| Bon-Zuordnung zu Artikeln | [vorhanden] | Vorschläge (Chips), gelernte Zuordnungen, Synonyme (`SYNONYME`) |
| Preisverlauf je Variante | [vorhanden] | Übersicht „Preise“, Varianten pro Bon-Name getrennt |
| Übersicht / Ausgaben | [vorhanden] | Gruppen je Laden, Ausgaben nach Regal, Wochenbudget |
| Bon-Foto speichern | [vorhanden] | Foto als Data-URL im Browser |
| Prospekt-Links | [vorhanden] | Nur Links zu offiziellen Seiten, keine Prospektinhalte |
| Sicherung | [teilweise] | „Sicherung anzeigen“ kopiert JSON als Text; Wiederherstellung per Text |
| Mehrgeräte-Sync / gemeinsame Liste | [fehlt] | Firebase nur vorbereitet, keine Konfiguration |
| Barcode/EAN | [fehlt] | Nicht im Code |
| Grundpreis (€/kg, €/l) | [fehlt] | Nicht im Code |
| Coupons, Gutscheine | [fehlt] | Nicht im Code |
| Rezepte / Vorlagen | [fehlt] | Nicht im Code |
| Statistik-Diagramme | [fehlt] | Übersicht zeigt Zahlen und Listen, keine Diagramme |
| Erinnerungen | [fehlt] | Nicht im Code |
| Automatisierte Tests | [fehlt] | Keine Testdateien im Repository |

## 3. Technik (Architekt)
- **Architektur:** Eine einzige Datei `index.html` mit ca. 10 MB. Darin stecken Stil, Programm und eingebettete Bilder (Base64). Das macht Änderungen fehleranfällig und Ladezeiten lang.
- **Speicher:** Nur `localStorage` im Browser. Keine Serverdaten, kein Konto, keine Synchronisation. Geräte sehen nicht dasselbe.
- **Sicherheit:** Keine Anmeldung, keine Datenübertragung nach außen (außer den Prospekt-Links). Für eine rein lokale App vertretbar. Für eine Mehrnutzer-Version fehlt alles.
- **Android:** WebView-Hülle, die `index.html` aus `assets` lädt. Versionen werden manuell gepflegt.
- **Performance:** Die Datei muss bei jedem Start vollständig geladen werden. Die Bilder machen den größten Teil aus.

**Vorschläge (technisch):**
1. [Vorschlag] Stil, Programm und Bilder in getrennte Dateien aufteilen. Bilder auslagern.
2. [Vorschlag] Einfache Tests für Bon-Parser, Zuordnung und Dubletten.
3. [Vorschlag] Versionsnummer nur an einer Stelle pflegen.

## 4. Produktdatenbank
- Der Katalog startet **leer** und füllt sich aus Bons und Eingaben. Es gibt keine eingebaute Sortimentsliste.
- Regal-Erkennung über `erkenneRegal` (Stichwörter). Der Katalog ist nach Nutzung gewachsen.
- **Nicht erfunden:** Ich erstelle keine Produkte, EANs oder Händlerzuordnungen ohne Quelle.
- Für EAN-Daten gibt es eine offene Quelle: Open Food Facts steht unter der ODbL-Lizenz und liefert Produktdaten mit EAN (siehe Quellen). Das wäre der sichere Weg für Barcodes und Produktnamen, mit Namensnennung.

## 5. Markt und Konkurrenz (Recherche)

Ich habe die Recherche auf die Angaben beschränkt, die in den Suchergebnissen belegt sind. Detaillierte Funktionsvergleiche für Listonic, AnyList und OurGroceries habe ich **nicht** geprüft.

- **Bring!:** Einkaufsliste mit Rezepten und Vorlagen, Angebote der Supermärkte direkt in der App, Kundenkarten. Gemeinsame Listen für mehrere Personen. (Quellen: getbring.com/en/features; mobiflip.de; iphone-ticker.de)
- **kaufDA, Marktguru, Tiendeo:** Prospekt- und Angebotsapps. Stark bei Angeboten, schwächer bei der eigenen Einkaufsliste. Marktguru hat laut Testbericht noch Lücken bei Empfehlungen. (Quellen: apps.apple.com kaufDA; appgefahren.de Marktguru; test.de Preisvergleichs-Apps)
- **Lücke für Einkaufsreihe:** Die Verbindung von eigener Liste, eigenen Bons, Preisverlauf je Variante und Reihenfolge je Markt. Das haben die genannten Apps nach den Quellen nicht als Kernfunktion.

Rechtlich: Prospektinhalte dürfen nicht automatisch kopiert werden. Das bleibt bei offiziellen Links.

## 6. Design (UI/UX)
- **Vorhanden:** Einheitliche Reiter unten, feste Breite, Karussell für Läden, Kreis-Markierung.
- **Auffällig:** Viele Stilregeln überschreiben sich gegenseitig (mehrfach `!important`). Das hat in dieser Sitzung mehrfach zu Darstellungsfehlern geführt.
- **Vorschlag:** Designsystem mit wenigen Tokens (Farben, Abstände, Radien) und eine Stilregel pro Element.
- **Vorschlag:** Schriftgrößen für ältere Nutzer um eine Stufe erhöhen, Kontrast in beiden Modi prüfen.

## 7. Fehlende Alltagsprodukte
Der Katalog ist leer, daher kann ich keine Lücke gegen eine Liste messen. Der Vorschlag: Eine Startliste aus Open Food Facts oder aus deinen eigenen Bons ableiten. Die Entscheidung liegt bei dir.

## 8. Verbesserungsvorschläge (mindestens 20)

| # | Vorschlag | Nutzen | Aufwand | Priorität |
|---|---|---|---|---|
| 1 | Datensicherung als Datei (statt Text) | hoch | niedrig | 1 |
| 2 | Wiederherstellung aus Datei | hoch | niedrig | 1 |
| 3 | Gemeinsame Liste (Firebase), sobald Konfiguration vorliegt | hoch | mittel | 2 |
| 4 | Dateien aufteilen (Stil, Programm, Bilder) | mittel | mittel | 2 |
| 5 | Tests für Bon-Parser und Dubletten | hoch | mittel | 2 |
| 6 | Grundpreis €/kg und €/l bei Bon-Positionen, falls Menge erkennbar | hoch | mittel | 2 |
| 7 | Sortierung nach Ersparnis je Variante | mittel | mittel | 3 |
| 8 | Statistik-Diagramme (Ausgaben je Woche, je Laden) | mittel | mittel | 3 |
| 9 | Erinnerung an regelmäßige Artikel | mittel | mittel | 3 |
| 10 | Vorlagen für wiederkehrende Einkäufe | mittel | niedrig | 2 |
| 11 | Barcode-Scan über Open Food Facts (mit Namensnennung) | hoch | mittel | 3 |
| 12 | Startkatalog aus Open Food Facts | mittel | mittel | 3 |
| 13 | Kontrast und Schriftgröße prüfen | mittel | niedrig | 2 |
| 14 | Designtokens statt verstreuter Stilregeln | mittel | hoch | 3 |
| 15 | Bon-Fotos in IndexedDB statt Base64 im Speicher | mittel | mittel | 2 |
| 16 | Versionsnummer an einer Stelle pflegen | niedrig | niedrig | 1 |
| 17 | Undo beim Löschen eines Bons | mittel | niedrig | 2 |
| 18 | Export der Statistik als CSV | niedrig | niedrig | 3 |
| 19 | Prospekt-Links als konfigurierbare Liste | niedrig | niedrig | 3 |
| 20 | Mehrere Listen gleichzeitig nutzen | mittel | mittel | 3 |

**Nicht empfohlen:** Coupons und Kundenkarten-Verwaltung. Dafür fehlen belastbare Datenquellen, und Kundendaten sind heikel.

## 9. Roadmap
1. **Sofort:** Datensicherung als Datei, Wiederherstellung, Versionsnummer an einer Stelle (Punkte 1, 2, 16).
2. **Kurzfristig:** Tests für Kernlogik, Grundpreis, Kontrast, Undo (Punkte 5, 6, 13, 17).
3. **Mittelfristig:** Gemeinsame Liste nach Firebase-Konfiguration, Dateien aufteilen, Bilder auslagern (Punkte 3, 4, 15).
4. **Später:** Statistik, Erinnerungen, Barcode über Open Food Facts (Punkte 8, 9, 11, 12).

## Quellen
- Bring! Funktionen: https://getbring.com/en/features
- Bring! Angebote in der App: https://www.mobiflip.de/bring-vom-prospekt-direkt-auf-die-einkaufsliste/
- Marktguru-Bewertung: https://www.appgefahren.de/marktguru-angebot-von-apples-empfehlung-ist-noch-ausbaufaehig-170880.html
- kaufDA: https://apps.apple.com/de/app/kaufda-prospekte-angebote/id365527345
- Preisvergleichs-Apps im Test: https://www.test.de/Preisvergleichs-Apps-im-Test-5990935-0/
- Open Food Facts, Lizenz: https://wiki.openfoodfacts.org/ODBL_License
