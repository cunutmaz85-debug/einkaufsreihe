# PWA: Installation, Icons, Offline, Updates

Kurzreferenz für die installierbare App (vor allem iPhone, „Zum Home-Bildschirm“).

## Dateien

| Datei | Zweck |
|---|---|
| `manifest.webmanifest` | Name, Farben, Icons, Kurzbefehle (Android), Screenshots |
| `sw.js` | Service-Worker: Offline-Start, Caches, Updates |
| `icons/icon-quelle.svg` | Quelle des App-Icons (Kassenbon mit abgehakten Zeilen), abgerundet |
| `icons/icon-maskable.svg` | gleiches Motiv, randlos (für maskable PNGs und iPhone) |
| `icons/icon-dunkel.svg` | Reserve: dunkle Variante, derzeit nirgends eingebunden |
| `icons/icon-192.png`, `icon-512.png` | Icons „any“ (transparent, abgerundet) |
| `icons/icon-maskable-192.png`, `-512.png` | Icons „maskable“ (randlos, Motiv in der sicheren Zone) |
| `icons/apple-touch-icon.png` | 180×180, randlos, ohne Transparenz (iOS rundet selbst) |
| `favicon.ico` | 16/32/48 px für Browser-Tabs |
| `icons/splash/start-<B>x<H>[-dunkel].png` | iOS-Startbilder je iPhone-Größe, hell und dunkel |
| `icons/screenshots/*.webp` | Screenshots für den Installationsdialog (Android/Chrome) |
| `netlify.toml` | Cache- und Sicherheitsheader |

Das Icon wird mit Playwright aus den SVGs gerendert (Skript im Arbeitsordner, nicht im Repo):
SVG ändern → PNGs neu erzeugen → Dateinamen gleich lassen.

## Caching (netlify.toml + sw.js)

- `sw.js`, `index.html`, `app.js`, `style.css`, `manifest.webmanifest`: `no-cache`
  (der Browser fragt jedes Mal nach; unverändert = 304, kaum Daten).
- `images/*`: Dateiname = SHA-1 des Inhalts → `max-age=1 Jahr, immutable`.
  **Ein geändertes Foto braucht deshalb immer einen neuen Dateinamen.**
- `icons/*`: eine Woche, danach Hintergrundprüfung.
- Im Service-Worker:
  - App-Dateien: Netz zuerst, nach 3 s Cache.
  - Produktfotos: Cache zuerst (eigener Cache `einkauf-bilder`, überlebt Versionswechsel).

## Neue Version ausliefern

1. Änderungen an `app.js` / `style.css` / `index.html` machen.
2. In `sw.js` `CACHE = 'einkauf-vNNN'` hochzählen (gleiche Nummer wie „Version vNNN“ in `index.html`).
   Ohne neue Nummer bemerkt der Browser keinen neuen Service-Worker; die Dateien kämen zwar
   über „Netz zuerst“ trotzdem, aber der Offline-Stand bliebe alt.
3. Nach Netlify pushen.
4. Auf dem iPhone: App schließen und neu öffnen (oder aus dem Hintergrund holen). Beim Öffnen holt
   die App die neuen Dateien; der neue Service-Worker übernimmt sofort (`skipWaiting`).

## iPhone-Besonderheiten

- iOS nimmt das Icon **nicht** aus dem Manifest, sondern aus `<link rel="apple-touch-icon">`.
- Startbild: nur über `<link rel="apple-touch-startup-image" media="…">`, eine Datei je Bildschirmgröße.
  Passt keine Datei, zeigt iOS eine leere Fläche.
- Neues Icon oder Name erscheint erst, wenn die App vom Home-Bildschirm gelöscht und neu hinzugefügt wird.
- Manifest-Kurzbefehle („Neue Liste“, „Auswahl“) gibt es auf dem iPhone nicht, nur bei Android/Chrome
  (lange auf das Icon drücken).
- Daten liegen in `localStorage`/IndexedDB der installierten App, getrennt von Safari.
  Löschen der App vom Home-Bildschirm löscht auch die Daten → vorher „Sicherung“.

## Prüfen

- Chrome DevTools → Application → Manifest (Icons, maskable-Vorschau) und Service Workers.
- Offline-Test: DevTools → Network → Offline, neu laden.
- Lighthouse 12 hat keine eigene PWA-Kategorie mehr; Best Practices und Performance gibt es weiterhin:
  `npx lighthouse <url> --only-categories=best-practices,performance --chrome-flags="--headless --no-sandbox"`
