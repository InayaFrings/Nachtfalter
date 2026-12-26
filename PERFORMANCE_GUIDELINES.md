# Leistungs-Regeln für Noctibat

Verbindlich für jede Änderung (Inaya, 26.12.2026): Noctibat soll sich jederzeit schnell, flüssig und wie eine echte App anfühlen. Sicherheit, richtige Daten und vorhandene Funktionen gehen immer vor Geschwindigkeit.

## Vor jeder Veröffentlichung

1. `node werkzeug/leistung/pruefen.mjs` (etwa 50 Sekunden). Es muss `BESTANDEN` dastehen. Nach Änderungen am Zeichnen, an Bildern oder Seiten auch `node werkzeug/leistung/pruefen.mjs wk` (Safari-Technik).
2. Neue Seite: in `ZIEL` in `pruefen.mjs` eintragen.
3. Sieben Fragen beantworten:
   1. Lädt etwas zusätzlich oder doppelt?
   2. Werden vorhandene Teile und Daten wiederverwendet?
   3. Kommt ein zweiter Besuch vom Gerät?
   4. Gibt es unnötige Datenbank-Abfragen oder Mithörer?
   5. Bleibt es am Handy schnell (vierfach gebremst, 390 px)?
   6. Sind Wechsel und Übergänge noch flüssig?
   7. Leidet ein anderer Bereich darunter?

Grenzen in `pruefen.mjs` nur anheben, wenn die Ursache geklärt ist, und den Grund hier unten eintragen.

## Seiten zeichnen

- Nie `location.reload()` für einen Wechsel, nie `app.innerHTML` von Hand. Immer `go()` bzw. `render()`; Daten vom Server über `softRender()` (wartet, solange gewischt oder getippt wird).
- `render()` vergleicht (`appMorph`) und ändert nur, was anders ist. Gleiches muss darum gleiches HTML ergeben: keine Zufallszahlen, Zeitstempel oder fortlaufenden Nummern ins HTML (Ausnahme `ai<n>`).
- Hauptseiten bleiben fertig liegen (`VC`). Wer Klassen eines Knotens per JS ändert, ruft danach `morphStale`.
- Während des Zeichnens nichts messen (`getBoundingClientRect`, `offsetHeight`, `innerWidth`, `scrollWidth` …). Messen in `requestAnimationFrame` und Ergebnisse merken (Vorbild `railRuf`/`railFit`). Nie abwechselnd messen und schreiben.
- Nichts, was länger als 50 ms am Stück rechnet. Lange Listen in Häppchen (Vorbild `moeVor`, `moeWarm`), Beiträge nach und nach (`feedMore`).
- `MutationObserver` auf die ganze Seite nur über `moRaf`, Rechnungen zur Breite nur über `onWResize`.

## Bilder

- WebP in der Größe, in der sie gezeigt werden. Dateien in `pwa/` immer mit `?v=…`, dann bleiben sie auf dem Gerät. Geändertes Bild = neue Nummer.
- Fotos als Daten-Text stehen nie direkt im HTML: In `render()` macht `bildKurz` daraus Blob-Adressen, an anderen Stellen `bildBlob(d)` benutzen. Gespeichert wird immer der Daten-Text, nie eine `blob:`-Adresse.
- `toDataURL` und `getImageData` in voller Größe blockieren alles. Stattdessen `toBlob`, kleine Prüfbilder, fertige Kacheln (`pwa/kl`, `pwa/moebel/k`).
- Platz vorher freihalten (Seitenverhältnis), damit nichts springt.
- Avatare immer über `avatar()`: fertige Bilder liegen in IndexedDB (`nf-av`).

## Was auf dem Gerät bleibt

| Inhalt | Ort | Aufgeräumt |
| --- | --- | --- |
| Seite (`/`) mit ihrer Fassung | Cache `nf-seite-1` | bei neuer Fassung ersetzt (`build.txt`) |
| Bibliotheken mit Versionsnummer, Schriften | Cache `nf-fest-1` | neuer Dateiname = neue Datei |
| Bilder aus `pwa/` mit `?v=` | Cache `nf-bilder-1` | höchstens 700, je Datei nur die neueste |
| Möbel- und Kleiderkacheln | IndexedDB `nf-mb` | alte Fassungen fliegen beim Start raus |
| Shop-Ebenen, fertige Avatare | IndexedDB `nf-sv2`, `nf-av` | alte Fassungen, höchstens 1400 Avatare |
| Firestore-Daten | Zwischenspeicher der Bibliothek | macht Firestore selbst |
| Fotos in dieser Sitzung | `PIMG`, `BKZ` | `piRaum`, `bildRaum` |

Jeder neue Speicher braucht eine Obergrenze und jemanden, der aufräumt. In der iPhone-App gibt es keinen Service Worker, dort hilft nur der normale Browser-Speicher und IndexedDB.

## Die ausgelieferte Seite

- `index.html` ist die Quelle. Bei jedem Push baut GitHub daraus eine kleine Hülle und Stücke unter `/t/` (`werkzeug/bau/bauen.mjs`). Der Name eines Stücks ist seine Prüfsumme: Nach einem Update lädt jedes Gerät nur, was sich geändert hat. Darum Änderungen klein halten und große Blöcke nicht ohne Grund umsortieren.
- Englische Texte immer als eigene Zeile `Object.assign(I18N_EN, {…})` nur mit Texten: Nur dann landen sie im Wörterbuch, das deutsche Besucher nicht laden.
- Nichts Neues im `<head>` vor `#sp0`. Bilder, die die Startseite nicht zeigt, erst später laden (Vorbild `petPre`).
- Startet die gebaute Seite nicht fehlerfrei oder fehlt etwas, bricht der Bau ab und die alte Fassung bleibt online: nach dem Push `gh run list --workflow seite.yml` ansehen.

## Vorladen

- Sichtbares zuerst. Vorladen beginnt frühestens 4,5 s nach dem Öffnen und pausiert beim Wischen, im Hintergrund und solange ein Chat lädt (`stoert()`), höchstens 4 gleichzeitig (Shop und Zimmer 6), mit `priority:'low'`, nie im Datensparmodus.

## Datenbank

- Erst Zwischenspeicher, dann Server; Profile über `loadProf` (höchstens alle 15 Minuten).
- Jeder `onSnapshot` braucht ein Ende. Vorbild `piWatch`/`piRaum`: hört nur zu, solange etwas gezeigt wird; `piFest` nur für Eigenes.
- Abfragen immer mit `limit`, keine ganze Sammlung ohne Grund. Nur schreiben, wenn sich etwas geändert hat.

## Bewegung

- Nur `transform` und `opacity` bewegen, nichts Unsichtbares laufen lassen (`ruhWire`, `aoffWire`), `prefers-reduced-motion` beachten.
- Tippen muss sofort sichtbar wirken, die Arbeit kommt ein Bild später (Vorbild `TAPNOW`).

## Begründete Ausnahmen

Noch keine.
