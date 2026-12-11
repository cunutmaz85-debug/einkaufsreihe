# Agenten-Runde 1 → v166 (11.12.2026)

Neun Rollen haben v165 geprüft. Umgesetzt wurde nur, was ohne Rückfrage geht (siehe CLAUDE.md).
Alles andere steht in `docs/OFFENE-FRAGEN.md`.

## Umgesetzt in v166

**Preise (Wunsch der Inhaberin/des Inhabers)**
- Preis in der Auswahl ändert sich durch Bons erst, wenn **zwei Bons hintereinander denselben neuen Preis** zeigen.
  Ein einzelner abweichender Bon wird in „Preise“ als „wird beim 2. gleichen Bon übernommen“ angezeigt.
- Selbst eingetragene Preise gelten sofort; eine Korrektur am selben Tag ersetzt den Eintrag statt einen neuen anzuhängen.
- „Preise“ zeigt den Auswahlpreis und die bestätigte Veränderung in Prozent.
- Ohne Bon: Abschluss summiert die Auswahlpreise und speichert den Einkauf (gekennzeichnet als „aus der Liste“).

**Bon-Import**
- MwSt-Tabelle, Zahlungs-, Gegeben- und Rückgeld-Zeilen werden nicht mehr als Artikel gelesen; nach der Summe wird nichts mehr übernommen.
- Mengenzeilen („2 x 0,89“) und Gewichtszeilen („1,026 kg x 1,99 EUR/kg“) zählen nicht doppelt.
- „Gesamtbetrag“ wird als Summe erkannt. Weitere Rabattwörter (Nachlass, Coupon).
- Datum: zweistelliges Jahr, Datum mit Uhrzeit bevorzugt, ungültige und zukünftige Daten verworfen (Hinweis in der Vorschau).
- Vorschau zeigt Bon-Summe, erkannte Summe, Pfand und warnt bei Abweichung. Pfand wird am Einkauf gespeichert.

**Übersicht und Budget**
- Wochen, Zwei-Wochen-Blöcke, „Nach Laden“ und Kartenkopf nutzen den bezahlten Betrag wie das Budget.
- Zwei-Wochen-Blöcke beginnen montags. Einkäufe ohne Datum lassen die Übersicht nicht mehr abstürzen.
- Grundpreis rechnet Mengenfaktor („6x0,33l“).

**Sicherheit und Daten**
- Import prüft Artikel (Anzahl/Preis nur als Zahl); zwei HTML-Einschleusungen geschlossen.
- PLZ ging bei jedem Neuladen verloren – behoben. GPS nur noch grob (ca. 1 km).
- Gespeicherte Daten werden beim Start bereinigt (App startet auch mit kaputten Einträgen).
- Zu großes Bon-Foto wird zurückgenommen, statt alle weiteren Speicherungen zu blockieren.
- CSP `form-action 'none'`, Prospekt-Links mit `noreferrer`.

**Sortiment**
- Regal-Erkennung: Säfte, Eistee, Punsch → Getränke; Fleischsalat → Käse & Aufschnitt; Tomatenmark, Passata, Dosen → Trockenware;
  Tofu → Milchprodukte; Weintrauben → Obst; Pilze, Spinat → Gemüse; TK nur als ganzes Wort.

**Design**
- „Wie das Gerät“ im Dunkelmodus funktioniert jetzt vollständig (vorher Mischzustand).
- Bessere Kontraste: Prozentwerte, Preispfeile, durchgestrichene Korb-Namen, Laden-Etikett, gedämpfter Text dunkel.
- Hinweis-Meldungen werden vom Screenreader angesagt.

**Tests**: `tests/smoke.py` von 9 auf 22 Prüfungen erweitert, alle bestanden.

## Für die nächste Runde vorgemerkt (ohne Rückfrage machbar)
- Preisfeld für Katalog-Artikel im Korb (Hinweis „zuerst Preis eintragen“ läuft ins Leere).
- Import: importierte Fotos sofort im Speicher übernehmen; Wiederherstellen ersetzt alle Felder.
- Bon-Zuordnung: längster passender Name gewinnt (H-Milch, Hackfleisch, Sahne, Mehl), Synonym-Gruppen.
- 54 Artikel ohne Bild, Bild nach Umbenennung verloren.
- Gelöschte umbenannte Startartikel kehren zurück (Rollen 1 und 4 widersprechen sich, nachprüfen).
- Design: abgeschnittene Mengenangabe, Name auf dunklem Foto, Hinweis bei leerer Liste, aria-Labels.
- Hinweis „lokal, ohne Konto“ in der App.

# Nachtrag → v167 (Bericht des Testers)

- Bon: Mengenzeile „2 x 0,79 1,58“ unter einem Namen ohne Preis wird diesem Artikel zugeordnet; der Rabatt darunter trifft den richtigen Artikel.
- Bon-Zuordnung nimmt den genauesten Katalog-Artikel statt des ersten (Gouda jung → Gouda, Milch 3,5 % → Milch frisch 3,5 %,
  Rinderhackfleisch → Hackfleisch, Kräuterbutter → Butter, Schlagsahne → Sahne, Weizenmehl → Mehl).
- Im Korb erscheint beim Abhaken eines Artikels ohne Preis das Preisfeld.
- Vorauswahl: Die Meldung nennt die Zahl der tatsächlich hinzugefügten Artikel.
- „Entfernen“-Knopf mit Beschriftung für Screenreader.
- Tests: 26 von 26 bestanden.

# v168 – Entscheidungen vom 11.12.2026 umgesetzt

- Bon ersetzt den in der App abgeschlossenen Einkauf vom selben Tag (Knopf „Beide behalten“ zum Rückgängigmachen).
- Rabatte und Pfand ändern die Artikelpreise nicht mehr; sie werden getrennt am Einkauf gespeichert. Die Summenprüfung rechnet Artikel + Pfand + Rabatte.
- Gewichtsware: Kilopreis und Gewicht werden gespeichert und im Preisverlauf gezeigt.
- Angetippte Artikel stehen sofort auf der Liste.
- Knopf „Standort erkennen“ entfernt, gespeicherte GPS-Werte werden gelöscht; PLZ bleibt.
- Doppelte Artikel zusammengeführt (Birne, Limette, TK-Pizza, TK-Pommes, Hefe / Backpulver, Eintopf / Suppe, Kiwi, Zitronen,
  Wassermelone, Brokkoli, Thunfisch (Dose), Müsli); Preise, Filialpreise und Zuordnungen wandern mit.
  Wieder ergänzte Startartikel werden sofort umbenannt (gelöschte kehren nicht zurück).
- Regale: Frischkäse → Milchprodukte, Snacks-Regal gefüllt, Kinderpunsch → Getränke, „gewürfelt schicken“ → Speckwürfel.
- Größere unsichtbare Trefferflächen an − / +, Haken und Entfernen.
- Hinweis „Produktbilder mit KI erzeugt · Alle Daten bleiben auf diesem Gerät“ unten in der App und im README.
- Netlify veröffentlicht nur noch die App-Dateien (nicht docs/, tests/, CLAUDE.md), mit noindex.
- Tests: 32 von 32.

Noch offen aus den Entscheidungen: persönliche Start-Bons aus app.js nehmen (vorhandene Daten auf dem Handy bleiben),
danach die neuen Funktionen (Bildschirm an, Laden aus Bon, bald fällig, günstigerer Laden, Teuerung, gültig bis, Sprache, CSV/Aldi Nord).

# v169 / v170 – freigegebene neue Funktionen

- **Bildschirm bleibt an** (Wake Lock), solange ein Einkauf in einem Laden läuft und Artikel offen sind. Browser ohne Unterstützung: keine Änderung.
- **Laden aus dem Bon erkannt**: Lidl, Aldi, Rewe, Edeka usw. in den ersten Zeilen wählen den Laden beim Bon-Import vor.
- **Angebote mit „gültig bis“** (optional). Abgelaufene Angebote verschwinden aus der Auswahl und sind in der Liste als „abgelaufen“ markiert. Ohne Datum gelten sie wie bisher 7 Tage.
- **Aldi Nord / Süd** in den Einstellungen wählbar (Prospekt-Link). CSV-Export gab es schon.
- **Bald wieder fällig**: Vorschläge nach eigenem Kaufrhythmus (Median der Abstände, mindestens 3 Einkäufe), oben in der Liste zum Antippen; fließt auch in die Vorauswahl ein.
- **Günstigerer Laden**: Etikett „Aldi −0,30 €“ am Artikel, nur aus eigenen Filialpreisen der letzten 60 Tage, ab 10 Cent.
- **Persönliche Teuerung**: Karte oben in „Preise“ – eigene Artikel heute gegen vor 3 Monaten (ab 3 Artikeln; bei Gewichtsware mit Kilopreis).
- **Spracheingabe**: Mikrofon neben der Suche (nur wenn der Browser es anbietet). „Milch, Butter und Bananen“ → bekannte Artikel auf die Liste, Unbekanntes ins Suchfeld.
  Hinweis: Bei Chrome wird die Sprache vom Browser-Hersteller ausgewertet; die App selbst sendet nichts.
- Tests: 41 von 41.
