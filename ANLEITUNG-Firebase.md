# Einkaufsreihe: gemeinsame Liste mit Firebase einrichten

Diese Anleitung ist die Vorbereitung. Die Funktion „gemeinsame Liste“ ist in der App noch nicht gebaut. Mit dem Konto und den Angaben unten kann sie später eingebaut werden.

## 1. Konto anlegen
1. Auf https://console.firebase.google.com mit einem Google-Konto anmelden.
2. „Projekt hinzufügen“ wählen, Namen eingeben (z. B. `einkaufsreihe`). Google Analytics kann aus bleiben.

## 2. Datenbank einrichten
1. Im Projekt links „Firestore-Datenbank“ öffnen, „Datenbank erstellen“.
2. Standort `europe-west3` (Frankfurt) wählen.
3. Zunächst im Testmodus starten. Vor einer echten Nutzung müssen die Regeln angepasst werden. Das machen wir gemeinsam.

## 3. Anmeldung einrichten
1. Links „Authentication“ öffnen, „Anmeldemethode einrichten“.
2. „Anonym“ aktivieren. Beide Partner nutzen dann die App ohne eigenes Passwort, und die Liste wird über einen gemeinsamen Code verbunden.

## 4. Web-App registrieren
1. In den Projekteinstellungen (Zahnrad) unter „Deine Apps“ auf das Web-Symbol `</>` klicken.
2. Namen eingeben, „App registrieren“.
3. Die angezeigte Konfiguration kopieren (`apiKey`, `projectId`, `appId` usw.) und mir geben.

## 5. Was du mir gibst
- Die Konfiguration aus Schritt 4 (sie ist nicht geheim, sie gehört zur App).
- Die Entscheidung, ob ihr einen gemeinsamen Code oder einen Einladungslink nutzen wollt.

Die Konfiguration geht nie an Dritte weiter. Die Zugangsdaten für Google selbst gibst du niemandem.
