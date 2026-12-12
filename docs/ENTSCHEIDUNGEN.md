# Entscheidungen

## 11.12.2026 (v166)

- **Apfel:** Es gibt nur eine Kachel „Apfel“ mit Foto. Beim Antippen erscheint eine Sorten-Auswahl (Egal, Braeburn, Elstar, Gala, Jonagold, Pink Lady, Granny Smith, Brauenbeuren, + Andere). Auf der Liste steht dann z. B. „Apfel (Gala)“.
- **Sorten überall:** Die gleiche Auswahl gilt für alle Artikel mit bekannten Sorten (z. B. Bananen, Birne, Kiwi, Tomaten, Paprika, Kartoffeln, Milch, Joghurt, Gouda, Tee, Wein). Doppelte Kacheln wurden zusammengelegt (z. B. „Äpfel“ und „Äpfel Sorte (Brauenbeuren)“ → „Apfel“, „Kiwi gold“ → „Kiwi (gold)“). Preise und Verlauf bleiben erhalten.
- **Fotos:** Vorhandene Bilder werden zugeordnet, wo sie passen. Die übrigen Artikel zeigen ein großes Symbol auf heller Fläche, bis ein eigenes Foto über den Stift hinzugefügt wird.

## 11.12.2026 (v167)

- **Einkaufsliste:** Hinzugefügte Artikel erscheinen immer auf der Liste, auch wenn vorher keine Liste gestartet wurde.
- **Laden-Anzeige:** Statt des großen Bildes steht oben nur ein kleines Banner mit Logo und „Lidl · Einkauf läuft“, darunter direkt die Artikel.
- **Einkauf abbrechen:** Knopf im Banner, mit Rückfrage („Wirklich abbrechen?“). Es wird nichts gespeichert, die Artikel bleiben auf der Liste, der Korb wird zurückgelegt. Rückgängig ist möglich.

## 11.12.2026 (v168)

- **Sorte auf der Liste ändern:** Artikel mit Sorten zeigen auf der Einkaufsliste ein kleines Feld (z. B. „Gala ▾“). Antippen öffnet die Sorten-Auswahl, die gewählte Sorte ersetzt die alte.
- **Sorten-Auswahl kleiner und sortiert:** „Egal“ steht vorn, dann alle Sorten alphabetisch, „+ Andere“ am Ende. Knöpfe und Symbole sind kleiner.
- **Vorschau statt Pull Request:** Nach jeder Version bekommt der Nutzer den Link zur Claude-Vorschau. Ein Pull Request wird nur auf ausdrücklichen Wunsch erstellt.

## 11.12.2026 (v169)

- **Preise je Artikel:** Eine Zeile je Artikel (z. B. „Apfel“ mit letztem Preis), ohne Unterzeilen für Sorten oder Bon-Bezeichnungen. Preise aller Sorten laufen unter dem Artikel zusammen. Beim Antippen erscheint nur der Preisverlauf mit Datum und Preis.

## 11.12.2026 (v170)

- **Laden automatisch:** Wer ohne Ladenwahl direkt in der Auswahl einen Artikel antippt, bekommt automatisch den Laden, der im Karussell vorne steht (sonst den häufigsten). Danach steht „Lidl · Einkauf läuft“. Die Vorauswahl-Karte erscheint dabei nicht.
- **Prospekt:** Unter dem Laden-Banner gibt es eine Verknüpfung „Prospekt von … ansehen“.
- **Laden ändern:** Antippen des Laden-Banners öffnet eine kleine Auswahl (Rewe, Edeka, Lidl, Aldi, Allgemein). Die Liste bleibt dabei erhalten.

## 11.12.2026 (v171)

- **Ein Oberbegriff je Artikelgruppe:** Milch umfasst jetzt frische Milch, H-Milch, Hafermilch, Sojamilch, Mandeldrink, Kondensmilch usw. als Sorten. Ebenso zusammengelegt: Hähnchen (Brust, Innenfilet, Flügel, Schenkel), Öl (Oliven-, Raps-, Sonnenblumenöl), Nüsse, Müsli, Müsliriegel, Zucker, Kekse, Vanille, Toastbrot, Fladenbrot, Aubergine, TK-Obst, Lachs.
- **Preise:** In der Auswahl stehen keine Preise mehr. Auf der Einkaufsliste (und im Korb) wird der Preis angezeigt.

## 11.12.2026 (v172)

- **Fehlende Bilder:** Die 45 bereits früher über Figma erzeugten Produktbilder (Zweig `claude/quirky-archimedes-95407c`, v174) wurden übernommen. Alle Kacheln in der Auswahl haben jetzt ein Bild.

## 11.12.2026 (Prüfrunde mit Agenten, v173)

- **Bon-Fotos (E-1):** Nur die Bon-Fotos aus dem öffentlichen Ordner entfernen, nachdem sie aufs Gerät übernommen wurden. Die Einkäufe bleiben vorerst im Code.
- **Auswahl-Zeile (E-2):** Nur „+“ in der Zeile; Bearbeiten und Löschen im Stift-Formular (öffnet per langem Drücken bzw. kleinem Stift).
- **Katalog-Namen (E-3):** Nur richtig schreiben: „Brauenbeuren“ → „Braeburn“ als Sorte (mit vorhandener Braeburn-Sorte zusammen), „gewürfelt schicken“ → „Schinken (Würfel)“.
- **Abschluss ohne Preis (E-4):** Als „Preis fehlt“ speichern; Summen zeigen das an, alte Einkäufe bleiben unverändert.
- **Einzahl-Namen und Spracheingabe (E-5):** nicht gefragt, Empfehlung übernommen: später.

## 11.12.2026 (v174, Rückmeldung nach v173)

- **Bald wieder fällig:** Klein auf der Liste lassen – eine zugeklappte Zeile „N Artikel bald fällig ›“ zum Aufklappen.
- **Neue Fotos:** Alle 9 über Figma erzeugen (Mais (Dose), Mayonnaise, Mehl, Nudeln, Zucker, Backmischung, Waschmittel, Butterkäse, Rinder-Minutensteaks); nur passende einbauen.
- **Übersicht:** Umschalter Woche / Monat / Gesamt, je Zeitraum eine Zeile mit Summe („KW 49 · 2.–8. Dez · 84,20 €“), Aufklappen zeigt Ausgaben nach Regal. Zwei-Wochen-Ansicht und getrennter Regal-Block entfallen.
- **Weitere Wünsche (ohne Rückfrage umgesetzt):** kein grüner Rand links an gewählten Auswahl-Kacheln; Korb-Zeile aufgeräumt (einheitliche Knöpfe, Preis klar beschriftet); Sorten lassen sich entfernen, ohne Sorten verschwindet das Sorten-Menü; Wurst und Aufschnitt (Wiener Würstchen, Salami, Schinken, Mettwurst, Leberwurst, Fleischwurst, Bockwurst, Bacon) ins Regal Fleisch; Fleisch-Fotos nochmals geprüft.

## 11.12.2026 (v175, Rückmeldung nach v174)

- **Fotos:** 4 weitere Fotos über Figma (Rohschinken, Räucherlachs, Schinkenwürfel, Kochschinken), vorher geprüft: kein passendes Bild im Projekt.
- **Laden-Liste (Listenansicht der Läden, nicht das Karussell):** Kein eigener Knopf „Rewe-Einkauf starten“ mehr; nur ein kleiner Text rechts unten in der Karte, die ganze Karte samt Bild ist antippbar.
- **Auswahl-Kachel:** Kein „+“ mehr. Rechts der Stift (Bearbeiten). Antippen der Kachel setzt den Artikel auf die Liste; erst dann erscheint der grüne Haken (gleiches Symbol wie bisher).
- **Bearbeiten-Formular:** Dort lassen sich auch die Sorten des Artikels bearbeiten (hinzufügen/entfernen).
- **Sorten-Aufklapper:** Hintergrund wie die Fläche, auf der die Kacheln liegen. Bei Artikeln mit Sorten steht der Name oben, „Sorten ▾“ unten; die Überschrift „Sorte für …“ entfällt.

## 11.12.2026 (Design-Richtung)

- **Redesign-Konzepte A/B/C (Figma):** abgelehnt – „sieht aus wie Bring!“. Die App soll sich von der Konkurrenz abheben; Claude soll selbst das beste Design und den besten Aufbau finden.
- **Produktfotos:** groß bleiben wie heute.
- **Laden-Liste:** „Einkauf starten ›“ nur als Text, die ganze Karte ist der Knopf.

## 12.12.2026 (Funktionen aus der Konkurrenz-Analyse, Icon)

- **Gewählt:** Preis-Hinweis, Gang-Reihenfolge sichtbar, Pfand-Tracker, Bon in Sekunden (Live-Text einfügen + Zusammenfassung), Persönliche Teuerung, Wischen zum Abhaken, Liste teilen per Link (ohne Server).
- **Nicht gewählt:** Budget und Listensumme.
- **App-Symbol und Startbildschirm:** sollen moderner werden („zu einfach“); Entwürfe mit Figma, Auswahl durch die Nutzerin.
- **Wischen zwischen Reitern:** nach links/rechts wischen wechselt den Reiter – aber nicht auf dem Laden-Karussell (dort verschiebt man die Karten) und nicht auf Elementen, die selbst gewischt werden (Abhaken).
- **Design D/E:** noch nicht entschieden.
