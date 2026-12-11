# Offene Fragen an dich

Hier sammelt das Team alles, was du entscheiden musst. Bis zu deiner Antwort wird daran
nichts umgesetzt. Antworte einfach im Chat, zum Beispiel „Frage 2: klein lassen“.

## Preise und Bons

1. **Bon nach dem Abschließen:** Du schließt den Einkauf in der App ab (mit den Preisen aus
   der Auswahl). Später fügst du den echten Bon desselben Einkaufs ein. Heute werden dann
   beide gezählt, die Ausgaben stehen doppelt. Soll der Bon den abgeschlossenen Einkauf vom
   selben Tag und Laden **ersetzen** (Empfehlung) oder nur damit **verknüpft** werden?
2. **Rabatt-Zeilen:** Ein Rabatt wird heute vom Artikel direkt darüber abgezogen. Steht
   davor eine Pfand-Zeile, trifft es eventuell den falschen Artikel. Soll ein Rabatt immer
   beim Artikel darüber bleiben oder als eigene Zeile „Rabatt“ gespeichert werden?
3. **Echte Bons zum Testen:** Hast du Bon-Texte von Lidl, Aldi, Rewe, Edeka (abgetippt
   oder aus der App kopiert)? Die Tests nutzen bisher nachgebaute Bons.
4a. **Artikel antippen ohne „Übernehmen“:** Wählst du einen Laden und tippst in der Auswahl Artikel an,
   ohne „Übernehmen“ zu drücken, erscheint „hinzugefügt“, aber die Liste bleibt leer. Sollen angetippte
   Artikel sofort auf der Liste stehen (Empfehlung), oder erst nach „Übernehmen“ (dann ohne irreführende Meldung)?
4b. **Kilopreis:** Bei Gewichtsware (Bananen 0,512 kg x 2,99 €/kg) wird nur der Betrag (1,53 €) gespeichert.
   Soll zusätzlich der Kilopreis im Preisverlauf stehen?
4. **Mengen:** Ist „2 ×“ bei einem Artikel die Anzahl Packungen? (aus v152, P2-9)

## Daten, Recht, Veröffentlichung

5. **Bilder:** Woher stammen die 532 Produktbilder in `images/` (selbst erzeugt, KI,
   hochgeladen)? Es gibt keine Bildnachweise.
6. **Öffentlich oder privat:** Ist die Netlify-Seite öffentlich erreichbar? Dann sind auch
   die echten Bon-Daten im Code (mit Ort) sichtbar, und es braucht Impressum und
   Datenschutzhinweis. Bei privater Nutzung reicht ein Passwortschutz.
7. **Standort-Knopf:** Der GPS-Standort wird nirgends genutzt (jetzt nur noch grob auf
   ca. 1 km gespeichert). Entfernen oder für etwas nutzen (z. B. nächster Markt)?

## Sortiment

8. **Doppelte Artikel:** Thunfisch / Thunfisch (Dose), Müsli / Cornflakes / „Müsli /
   Cornflakes“, Birne/Birnen, Limette/Limetten, TK-Pizza/Tiefkühl-Pizza, TK-Pommes/Pommes,
   Kiwi gold/Kiwi, Zitrone Bio/Zitronen, Melone/Wassermelone, Brokkoli Grün/Brokkoli.
   Zusammenführen (Preise bleiben erhalten)?
9. **Frischkäse:** Regal „Käse & Aufschnitt“ oder „Milchprodukte“?
10. **Regal „Snacks“:** Chips, Kekse, Gummibärchen dorthin verschieben, oder das Regal entfernen?
11. **„gewürfelt schicken“:** Ist „Schinkenwürfel“ gemeint? Teewurst eigener Artikel?
12. Sollen Snacks und Kinderpunsch angelegt werden? (aus v152)

## Design

13. **Touch-Flächen:** − / + und Haken sind 24 px groß (empfohlen 44 px). Unsichtbar
    vergrößern, so dass die Icons klein bleiben, oder so lassen?
14. **Kopfzeile:** Die Icons oben wechseln je Reiter und springen. Feste Plätze?
15. **Leiste unten im Dunkelmodus:** Sie ist hellgrau und blendet. Dunkel machen?

## Neue Funktionen (Vorschläge aus Markt und Innovation)

16. Welche davon sollen als Nächstes gebaut werden?
    - a) Bildschirm bleibt im Laden an, solange Artikel offen sind
    - b) Laden automatisch aus dem Bon-Text erkennen
    - c) Angebote mit „gültig bis“
    - d) „Bald wieder fällig“ nach eigenem Kaufrhythmus
    - e) Hinweis „bei Aldi 0,30 € günstiger“ direkt in der Liste
    - f) Persönliche Teuerung („deine Artikel kosten 4 % mehr als vor 3 Monaten“)
    - g) Spracheingabe
    - h) Gemeinsame Liste (braucht Firebase)
    - i) CSV-Export der Ausgaben, Aldi-Nord-Prospekt-Link
