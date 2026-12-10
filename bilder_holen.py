#!/usr/bin/env python3
"""
Holt Artikelbilder von Wikimedia Commons. Kein API-Schlüssel nötig.
Es werden nur Bilder mit freier Lizenz genommen (CC0, Public Domain, CC BY, CC BY-SA).
Die Lizenz und der Urheber jedes Bildes werden mitgespeichert.

Ablauf:
  1. artikel.json anlegen: {"Karotten": "carrot", "Sonnenblumenkerne": "sunflower seeds"}
     (Schlüssel = Artikelname in der App, Wert = englischer Suchbegriff)
  2. python3 bilder_holen.py suchen
     -> pro Artikel bis zu 3 Vorschläge in kandidaten/<Artikel>/1.jpg, 2.jpg, 3.jpg
        plus lizenz.txt mit Lizenz und Urheber
  3. In kandidaten/<Artikel>/ alle Bilder löschen außer dem gewünschten.
  4. python3 bilder_holen.py fertig
     -> fertige Bilder in fotos/<Artikel>.jpg (600 px, JPEG) und fotos/CREDITS.txt

Einrichtung:
  pip install requests pillow
"""
import html
import json
import os
import re
import sys

import requests
from PIL import Image

NAMEN_DATEI = "artikel.json"
KANDIDATEN = "kandidaten"
FOTOS = "fotos"
API = "https://commons.wikimedia.org/w/api.php"
KENNUNG = {"User-Agent": "einkaufsreihe-bildsuche/1.0 (privat)"}
ERLAUBT = ("cc0", "public domain", "cc by")  # "CC BY-SA" beginnt ebenfalls mit "cc by"


def ordnername(name):
    return re.sub(r'[\\/:*?"<>|]', "_", name)


def sauber(text):
    return html.unescape(re.sub(r"<[^>]+>", "", text or "")).strip()


def lizenz_ok(lizenz):
    l = (lizenz or "").lower()
    return any(l.startswith(e) for e in ERLAUBT)


def suchen():
    with open(NAMEN_DATEI, encoding="utf-8") as f:
        artikel = json.load(f)
    for name, suchbegriff in artikel.items():
        ziel = os.path.join(KANDIDATEN, ordnername(name))
        os.makedirs(ziel, exist_ok=True)
        if any(f.endswith(".jpg") for f in os.listdir(ziel)):
            print("übersprungen (schon Kandidaten vorhanden):", name)
            continue
        antwort = requests.get(
            API,
            headers=KENNUNG,
            params={
                "action": "query",
                "generator": "search",
                "gsrsearch": suchbegriff,
                "gsrnamespace": 6,
                "gsrlimit": 25,
                "prop": "imageinfo",
                "iiprop": "url|extmetadata",
                "iiurlwidth": 800,
                "format": "json",
            },
            timeout=30,
        )
        antwort.raise_for_status()
        seiten = (antwort.json().get("query") or {}).get("pages", {}).values()
        treffer = []
        for seite in seiten:
            info = (seite.get("imageinfo") or [{}])[0]
            url = info.get("thumburl") or info.get("url") or ""
            if not url.lower().endswith((".jpg", ".jpeg", ".png")):
                continue
            meta = info.get("extmetadata") or {}
            lizenz = (meta.get("LicenseShortName") or {}).get("value", "")
            if not lizenz_ok(lizenz):
                continue
            urheber = sauber((meta.get("Artist") or {}).get("value", ""))
            treffer.append((url, lizenz, urheber, seite.get("title", "")))
            if len(treffer) == 3:
                break
        lizenzen = []
        for i, (url, lizenz, urheber, titel) in enumerate(treffer, start=1):
            bild = requests.get(url, headers=KENNUNG, timeout=40)
            bild.raise_for_status()
            with open(os.path.join(ziel, f"{i}.jpg"), "wb") as f:
                f.write(bild.content)
            lizenzen.append(f"{i}.jpg | {lizenz} | {urheber} | {titel}")
        with open(os.path.join(ziel, "lizenz.txt"), "w", encoding="utf-8") as f:
            f.write("\n".join(lizenzen) + ("\n" if lizenzen else ""))
        print(f"{name}: {len(treffer)} Vorschläge mit freier Lizenz")
    print("Jetzt in kandidaten/ das gewünschte Bild behalten, dann: fertig")


def fertig():
    with open(NAMEN_DATEI, encoding="utf-8") as f:
        artikel = json.load(f)
    os.makedirs(FOTOS, exist_ok=True)
    credits = []
    for name in artikel:
        ziel = os.path.join(KANDIDATEN, ordnername(name))
        if not os.path.isdir(ziel):
            print("fehlt:", name)
            continue
        bilder = sorted(f for f in os.listdir(ziel) if f.lower().endswith(".jpg"))
        if len(bilder) != 1:
            print(f"übersprungen, bitte genau ein Bild lassen ({len(bilder)} da):", name)
            continue
        img = Image.open(os.path.join(ziel, bilder[0])).convert("RGB")
        img.thumbnail((600, 600))
        img.save(os.path.join(FOTOS, ordnername(name) + ".jpg"), "JPEG", quality=80)
        lizenz_datei = os.path.join(ziel, "lizenz.txt")
        if os.path.exists(lizenz_datei):
            with open(lizenz_datei, encoding="utf-8") as f:
                zeilen = [z for z in f.read().splitlines() if z.startswith(bilder[0])]
            credits.append(f"{name}: " + (zeilen[0] if zeilen else "Lizenz bitte prüfen"))
        print("ok:", name)
    with open(os.path.join(FOTOS, "CREDITS.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(credits) + "\n")
    print("Fertig. Ordner fotos/ als ZIP hier hochladen.")


if __name__ == "__main__":
    befehl = sys.argv[1] if len(sys.argv) > 1 else ""
    if befehl == "suchen":
        suchen()
    elif befehl == "fertig":
        fertig()
    else:
        print(__doc__)
