# Leistungs-Regeln für Noctibat

Verbindlich für jede Änderung (Inaya, 26.12.2026): Noctibat soll sich jederzeit schnell, flüssig und wie eine echte App anfühlen. Sicherheit, richtige Daten und vorhandene Funktionen gehen immer vor Geschwindigkeit.

## Vor jeder Veröffentlichung

1. `node werkzeug/leistung/pruefen.mjs` (etwa 50 Sekunden). Es muss `BESTANDEN` dastehen. Nach Änderungen am Zeichnen, an Bildern oder Seiten auch `node werkzeug/leistung/pruefen.mjs wk` (Safari-Technik).
2. Neue Seite: in `ZIEL` in `pruefen.mjs` eintragen.
   Große Änderungen zusätzlich mit 300 Freunden messen und gegen die alte Fassung vergleichen (alte `index.html` vorher wegkopieren):
   - `node werkzeug/leistung/vergleich.mjs <alt> 300 0 1/4` (bis `4/4`): Zeiten alt und neu nebeneinander.
   - `node werkzeug/leistung/gleich.mjs <alt>`: Sehen alle Seiten noch gleich aus? Mit `-` statt `<alt>`: Listen, Suchen, Auswahl, Speichern.
   - `node werkzeug/leistung/tief.mjs 1/16 300` (bis `16/16`, höchstens drei gleichzeitig): drückt jeden Knopf auf jeder Seite.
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

## Lange Listen und Unsichtbares (seit v1489)

- Jede Liste, die mit der Zahl der Freunde, Mitglieder oder Chats wächst, läuft über `liste(k, l, f, q, s, min)`: Sie zeichnet 30 Einträge und legt beim Scrollen nach. Ohne diese Grenze kostete der Reiter Chats mit 300 Freunden am Handy 2,3 Sekunden.
  - `k` = `'<seite>:<name>'`; beim neuen Betreten der Seite fängt sie wieder klein an (`listeFrisch`), beim Zurückgehen nicht.
  - Suchfeld: der Kasten trägt `data-lic="<k>"`, die Eingabe ruft `listeNeu(kasten, suchtext)`. Gesucht wird in allen Einträgen, nicht nur in den gezeichneten.
  - Listen zum Ankreuzen, deren Auswahl in den Knöpfen selbst steht: vor dem Suchen `listeAlle(kasten)`, und mit `min` steht schon Gewähltes immer da.
- Waagerechte Reihen mit Teilen (`.shopgrid` in Mall, Möbelhaus, Garderobe, Zimmer, Anmeldung) über `reihe(k, l, f, bis)`: 12 Kacheln sofort, der Rest beim Wischen (`reiheFuell`). `bis` = Stelle des ausgewählten Stücks, damit es immer dasteht. Der Platzhalter `.rhmehr` ist so breit wie der fehlende Rest; ändert sich die Kachelbreite im CSS, muss seine Rechnung mit. Prüfen: `node werkzeug/leistung/reihen.mjs <alte index.html>` (auch mit `1280`).
- Neue CSS-Regeln nie blind an eine passende Stelle setzen: Abschnitte wie `@media (min-width:99999px)` gelten nie. Im Browser nachsehen, ob die Regel wirkt.
- Ein geschlossenes Fenster oder ein zugeklappter Bereich wird nicht gerechnet, auch nicht „nur versteckt“ (Vorbild `friendPanel`).
- Ändert sich eine Zeile, wird diese Zeile getauscht, nicht die Seite (Vorbild `olNeu`).
- Rechnungen mit gleichem Ergebnis (Muster, Farben) über `merkZ` merken, immer mit Obergrenze. Im Vergleich von `sort` nichts rechnen, vorher merken. Datumsformate über `datF`, nie `toLocaleTimeString` je Zeile.
- `isFriend` und Ähnliches in Schleifen immer über ein `Set`.

## Speichern (seit v1489)

- `save()` darf jederzeit gerufen werden: Mit Verbindung schreibt es gebündelt kurz danach (`saveJetzt`), beim Verlassen der Seite sofort. Nie selbst `localStorage.setItem(KEY …)`.
- Beim Abmelden und Kontowechsel den Stand nur mit `saveWeg()` löschen, sonst schreibt ein wartender Auftrag ihn zurück.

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

- Namen, Anzahl und Existenz von Konten kommen aus `NM` (`handles`, ohnehin live). Dafür nie ein Profil laden: Ein Profil ist bis 240 KB groß, der Eintrag in `handles` keine 1 KB.
- Profile, Bestände und „zuletzt da“ erst holen, wenn die Zeile gezeichnet wird, nie für eine ganze Liste auf Vorrat.
- Ein Profil gilt 6 Stunden als aktuell, wenn `handles.av` mit `~` beginnt: Das ist eine Prüfsumme über den ganzen Profilinhalt (`profMeld`), jede Änderung kommt also sofort an. Neue Profilfelder zählen von selbst mit. Felder, die sich ständig ändern, in `profMeld` ausnehmen.
- Das eigene Profil nie nur für einen Zeitstempel hochladen, jedes Schreiben startet zwei Prüfungen auf dem Server. „Zuletzt da“ steht in `presence/lastseen`.
- Schlägt eine Abfrage fehl, darf das nächste Zeichnen sie nicht sofort wiederholen (sonst Endlosschleife, so bei „Gelikte Beiträge“).

## Bewegung

- Nur `transform` und `opacity` bewegen, nichts Unsichtbares laufen lassen (`ruhWire`, `aoffWire`), `prefers-reduced-motion` beachten.
- Tippen muss sofort sichtbar wirken, die Arbeit kommt ein Bild später (Vorbild `TAPNOW`).
- Neue endlose Bewegungen, die nicht in einem der Kästen aus `RU_SEL` liegen, dort eintragen (v1558): Die kleine Uhr am Ende des Salons (`.feedmore`) lief ungesehen weiter und kostete dauernd 16 % (vierfach gebremst), jetzt 1 %. Messen mit `node werkzeug/leistung/bewegt.mjs salon` (auch `profil`, `farben`): `anim` = laufende Bewegungen, `layout` muss im Stehen nahe 0 sein.
- Werte an `:root` gesammelt setzen (Vorbild `PFQ` in `pixFarbe`), jedes einzelne Setzen rechnet die ganze Seite neu.
- Alle Breiten auf einmal prüfen: `node werkzeug/leistung/breiten.mjs 320,375,820,1280` (mit `NF_BILDER=<ordner>` samt Bildern).

## Teilen aus anderen Apps

- Nichts, was man beim Teilen sieht, wartet auf die Verbindung (v1607): Leute, Farben und Bilder kommen vom Gerät (`shTargets`, `snapTeil`), die schnelle Liste (`bzLauf`) braucht kein Netz. Prüfen: `node werkzeug/pruef/konten.mjs teilenschnell` (Server antwortet erst nach neun Sekunden).
- Das Vorbauen (`tvLauf`) wartet über `tvRuhe`/`tvStoert` beim Wischen, beim Tippen, kurz nach jedem Antippen und solange ein Chat lädt. Neue Schritte darin immer hinter `await tvRuhe()`. Messen: `node werkzeug/pruef/konten.mjs vorratruck` (300 Freunde, vierfach gebremst; `NF_OHNE=1` = ohne Vorbauen). Nur auf ruhigem Rechner aussagekräftig (`uptime` vorher ansehen).
- Lässt sich ein Bild nicht laden, wird die Kachel ohne es abgelegt und erst nach fünf Minuten neu versucht (`f`), nie bei jedem Durchlauf.
- Verschickt wird in `teiSend` mit Nachrichten-Nummern, die vorher feststehen (`d.p`): Nach einem Abbruch wird zuerst nachgesehen (`teiDa`), nie blind neu geschickt. Was währenddessen dazukommt, wartet in `TEI.q`. Prüfen: `node werkzeug/pruef/konten.mjs teilensicher`.
- `publishProfile` schreibt nie, bevor die Kontosicherung geladen ist (`cloud.loaded`), auch nicht beim frühen Start (`TEI.los` in `cloudInit`).

## Begründete Ausnahmen

Noch keine.

## Der Start darf nie hängen (v1604, 28.12.2026)
- Die Seite besteht aus rund 80 Stücken, die nacheinander laufen. Bleibt eines stecken, ohne einen Fehler zu melden, stand früher alles für immer beim Logo. Jetzt passt ein Wächter im `<head>` auf: 15 s ohne neues Stück = frisch laden (`?neu=…`, ohne Zwischenspeicher, höchstens zweimal), danach der Knopf „Nochmal versuchen“. `window.NF_DA` = Start hat geklappt.
- `nf-push-sw.js`: jeder Schritt hat eine Frist (`frist`, `ganz`). Nie ein nacktes `await fetch` oder `caches.open` in den Weg der Startseite legen.
- iPhone-App (`WebViewController.swift`): eigener Wächter, der eine hängende Ansicht ersetzt und zuletzt „Keine Verbindung“ zeigt.
- Prüfen: `node werkzeug/bau/bauen.mjs <ordner>`, dann `node werkzeug/pruef/start.mjs <ordner> cr` und `wk`.
