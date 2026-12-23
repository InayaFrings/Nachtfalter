/* Noctibat Fashion-Studio: Info-Knopf (Inaya 02.12.2026: „neben dem Ordner oben ein Info-Button, wenn man draufklickt, sieht man alle Tools und wie sie
   funktionieren“). Die Erklärungen kommen, wo es geht, aus TOOLINFO (werkzeug.js); die Symbole aus ICO bzw. direkt aus den Knöpfen der Seite.
   Neue Werkzeuge bitte hier mit eintragen. Für Helfer fehlen, was sie nicht haben (Haut & Augen, Grundfigur, Shop, Helfer verwalten). */
const INFO_SECT = () => {
 const h = istHelfer(), dom = id => { const b = $(id); return b ? b.innerHTML : ''; };
 const T = k => (TOOLINFO[k] || [k, ''])[1];
 return [
  ['Oben in der Kopfzeile', [
   !h && [dom('b-helfer'), 'Helfer', 'Anfragen von Helfern freischalten oder ablehnen, Helfer entfernen. Die Zahl zeigt offene Anfragen.'],
   !h && [dom('b-ha'), 'Haut & Augen', 'Hautfarben und Augenfarben der Grundfiguren zuschneiden, Farben einstellen und in Noctibat veröffentlichen.'],
   [dom('b-ordner'), 'Ordner', h ? 'Alle Entwürfe im Ordner „Helfer“ und der Papierkorb („Zuletzt gelöscht“, 30 Tage).' : 'Alle gespeicherten Entwürfe: Owner, Claude, Helfer und „Zuletzt gelöscht“ (30 Tage wiederherstellbar).'],
   [dom('b-info'), 'Info', 'Diese Übersicht.'],
   ['<b class="itxt">F | M</b>', 'Frau / Mann', 'Wechselt die Grundfigur. Jedes Teil gibt es je Figur, „Auf Mann/Frau übertragen“ kopiert es hinüber.'],
   ['<b class="itxt">◯</b>', 'Reiter', 'Die runden Symbole darunter sind die Abteilungen wie im Shop (Kleider, Oberteile … Objekt gestalten). Der Name steht darunter.'],
  ]],
  ['Oben im Bild', [
   [svgI('undo'), 'Zurück', 'Macht den letzten Schritt rückgängig, beliebig oft, auch nach Speichern und Neuladen.'], [svgI('redo'), 'Vor', 'Holt einen rückgängig gemachten Schritt wieder.'],
   [svgI('groesse'), 'Pinselgröße', 'Regler oben in der Mitte: 1 bis 80 Bildpunkte, unten fein abgestuft.'],
   [dom('b-bg'), 'Hintergrund', 'Dunkel, hell oder Karo (Karo = durchsichtig), damit man jedes Teil gut sieht.'],
   !h && [dom('b-figed'), 'Grundfigur bearbeiten', 'Die Grundfigur selbst ausbessern (z. B. Weiß zwischen den Fingern wegradieren). Gilt danach überall im Studio.'],
   [dom('b-fig'), 'Grundfigur aus/an', 'Blendet die Figur aus, dann sieht man nur das Teil auf Karo.'],
   [dom('b-zone'), 'Passform', 'Zeigt in Lila, wo das Teil liegen darf. Mit Skizze, „Fläche dazu/weg“ selbst zeichnen und unter einem Namen speichern.'],
   [dom('b-fit'), 'Zoom', 'Auf den Bereich zoomen bzw. die ganze Figur zeigen.'],
   [dom('b-voll'), 'Großer Arbeitsbereich', 'Bild bildschirmfüllend, Werkzeuge links, Ebenen und Farben rechts. Oben in der Ebenen-Leiste wieder klein machen.'],
  ]],
  ['Malen', ['hand', 'schminke', 'stift', 'pipette', 'radier', 'zurueck', 'original', 'holen', 'vorhol', 'hinschieb', 'muster', 'fuellen', 'kante', 'markieren'].map(k => [k, (TOOLINFO[k] || [k])[0], T(k)]).concat([
   ['vorlage', 'KI-Bild im Hintergrund', 'Blendet bei Radierer, KI-Bild-Pinsel usw. das KI-Bild blass lila ein bzw. aus.'],
   ['staerke', 'Deckkraft', 'Wie stark Stift und Radierer wirken (10–100 %).'], ['weich', 'Weicher Rand', 'Mitte voll, zum Rand hin weicher, wie bei PicsArt.'],
   ['ki', 'Markiertes neu zeichnen', 'Nach „Markieren“: die KI zeichnet nur die markierte Stelle neu.']])],
  ['Auswählen', ['zauber', 'lasso', 'farbbereich', 'stueck'].map(k => [k, (TOOLINFO[k] || [k])[0], T(k)]).concat([
   ['alle', 'Alles auswählen', 'Das ganze Teil ist ausgewählt.'], ['toleranz', 'Toleranz', 'Bei Zauberstab und Farbbereich: wie ähnlich die Farbe sein muss.'],
   ['dup', 'Duplizieren', 'Kopie der Auswahl daneben (danach verschieben).'], ['seite', 'Auf die andere Seite', 'Gespiegelte Kopie auf der anderen Körper- bzw. Gesichtshälfte, z. B. das zweite Auge.'],
   ['sperren', 'Auswahl sperren', 'Pinsel ändern die Auswahl nicht, nur das drum herum.'], ['innen', 'Nur in der Auswahl', 'Pinsel ändern nur die Auswahl.'],
   ['weg', 'Auswahl entfernen', 'Löscht die ausgewählte Stelle.'], ['nur', 'Nur Auswahl behalten', 'Löscht alles außer der Auswahl.'],
   ['runter', 'Hinter den Avatar', 'Legt die Auswahl auf die hintere Ebene (z. B. Haare zwischen Arm und Körper).'], ['aufheben', 'Auswahl aufheben', 'Auswahl weg, nichts wird gelöscht.']])],
  ['Bewegen und Form', ['verschieben', 'anordnen', 'skalieren', 'formen', 'gitter'].map(k => [k, (TOOLINFO[k] || [k])[0], T(k)]).concat([
   ['eckfrei', 'Ecken frei verzerren', 'Nur bei „Anordnen“: an = jede Ecke des Rahmens einzeln ziehen (z. B. Rock unten breiter), aus = Ecken vergrößern gleichmäßig. Die Griffe in der Seitenmitte machen schmaler/breiter bzw. kürzer/länger.'],
   ['spiegeln', 'Spiegeln', 'Spiegelt die Auswahl bzw. das ganze Teil.'], ['symL', 'Symmetrisch links → rechts', 'Linke Hälfte auf die rechte spiegeln (an der Mitte der Figur).'],
   ['symR', 'Symmetrisch rechts → links', 'Rechte Hälfte auf die linke spiegeln.']])],
  ['Ausschneiden und Säubern', [
   ['ausschneiden', 'Objekt ausschneiden', 'Das Gemalte sauber aus dem KI-Bild freistellen.'],
   ['hg', 'Hintergrund entfernen', 'KI-Freistellung: das Objekt bleibt Pixel für Pixel, weicher Rand ohne Saum.'], ['hgorig', 'Original wiederherstellen', 'Stand vor dem Freistellen.'],
   ['haar', 'Haare sauber ausschneiden', 'Nur bei Haaren: nur die Haare aus dem KI-Bild, Gesicht frei, Glatze ganz bedeckt.'],
   ['hinterhaar', 'Hinterhaare ergänzen', 'Nur bei Haaren: Strähnen laufen hinter dem Körper durch, auf der Ebene Hinterhaare.'],
   ['schnitt', 'Avatar als Schnittmaske', 'Wo der Avatar liegt, fällt das Teil weg; danach mit „Zurückholen“ z. B. den Pony wieder hervormalen.'],
   ['umriss', 'Umriss sauber ausschneiden', 'Nur der äußere Umriss, Zacken und Krümel weg, kleine Löcher gefüllt.'], ['koerper', 'An den Körper', 'Alles weg, was über die Figur hinausragt.'],
   ['kantev', 'Kante verbessern', 'Wie in Photoshop: Fenster mit Reglern. Glätten (Umriss ohne Zacken), Weiche Kante (Übergang in Pixeln), Kontrast (Übergang härter), Kante verschieben (Umriss nach innen oder außen), Farben dekontaminieren (kein heller oder dunkler Saum). Live-Vorschau, dann Übernehmen oder Abbrechen. Mit Auswahl nur dort.'],
   ['saeubern', 'Kanten säubern', 'Nur die Ränder glätten, nichts wird abgeschnitten.'], ['abtragen', 'Rand weich ausblenden', 'Weicher Verlauf an den Außenkanten, wie wenn du mit dem weichen Radierer am Rand entlangfährst. Innen bleibt alles. Öfter tippen = weicher.'],
   ['scharf', 'Schärfer stellen', 'Ein Tipp macht das Teil etwas schärfer: Details und Linien klarer, ohne Pixelkanten und ohne bunte Säume. Öfter tippen = schärfer, mit Auswahl nur dort, Zurück nimmt es weg.'],
   ['schleier', 'Weißen Schleier entfernen', 'Helle Reste vom KI-Hintergrund am Rand weg, weiße Teile bleiben weiß.']]],
  ['Speichern (Werkzeugleiste)', [['png', 'Als PNG', 'Mit durchsichtigem Hintergrund herunterladen.'], ['varianten', 'Vier Haarfarben', 'Nur bei Haaren: als vier Entwürfe speichern (Schwarz, Platinblond, Dunkelblond, Braun).'], ['farbreihe', 'In mehreren Farben speichern', 'Das eingefärbte Teil in allen Shop-Farben oder in deinen gewählten Farben (auch eigene) als eigene Entwürfe speichern, auf Wunsch gleich als Farbfamilie im Shop: eine Karte mit Farbfeld.']]],
  ['Ebenen und Farben (rechts im Bild)', [
   ['<b class="itxt">≡</b>', 'Ebenen', 'Teil (vorn), Avatar (gesperrt), Unterlage bzw. Hinterhaare (hinter dem Avatar) und KI-Bild (nur ansehen). Antippen wählt, worauf die Werkzeuge wirken.'],
   [svgI('vorlage'), 'Auge und Deckkraft', 'Auge blendet eine Ebene aus, der Regler macht sie zum Ansehen durchsichtiger (gespeichert wird immer voll).'],
   ['<b class="itxt">↓</b>', 'Pfeil am Teil', 'Teilt das Teil am Umriss des Avatars: was daneben liegt, kommt nach hinten.'],
   ['farbstift', 'Farbstift', 'Malt die zuletzt gewählte Umfärbung (Farbfeld oder „Farbe anpassen“) auf Stellen, die die Auswahl nicht getroffen hat. Licht und Schatten bleiben.'],
   ['farbradier', 'Farbradierer', 'Holt unter dem Pinsel die Farben von vor dem Umfärben zurück. Die Form bleibt, nur die Farbe geht weg.'],
   ['stift', 'Stift-Farbe', 'Farbe für den Stift, mit der Pipette aus dem Bild nehmen.'],
   ['<span class="idot"></span>', 'Farbfeld', 'Färben das Teil um (bei Haaren als Haarfarbe). Mit Auswahl nur die Auswahl. Plus = eigene Farbe (färbt schon beim Wählen um, das Farbfenster bleibt offen, bis du daneben tippst), danach liegt sie im Ordner mit dem Paletten-Symbol.'],
   ['<b class="itxt">H S L</b>', 'Farbe anpassen', 'Farbton, Sättigung, Helligkeit und Umfärben auf eine Farbe. Ohne Auswahl das ganze Teil, mit Tropfen/Zauberstab/Lasso-Auswahl nur dort.'],
  ]],
  ['Seitenkasten', [
   ['<b class="itxt">✎</b>', 'Weiter bearbeiten', 'Öffnet die gezeigte gespeicherte Version mit allen Werkzeugen. Versionen darunter antippen = ansehen.'],
   [svgI('speichern'), 'Speichern', h ? 'Legt das Teil als neue Version im Ordner „Helfer“ ab.' : 'Legt das Teil als neue Version ab (mit KI-Bild, Ebenen getrennt).'],
   ['<b class="itxt">⧉</b>', 'Als neue Variante', 'Eigener Entwurf mit dem jetzigen Stand, das Original bleibt.'],
   ['<b class="itxt">↺</b>', 'Nochmal entwerfen / Verwerfen', 'Neues KI-Bild mit derselben Beschreibung bzw. das offene Teil wegwerfen.'],
   ['<b class="itxt">⚙</b>', 'Anpassen', 'Farbe, Lage, Größe, Rand und Deckkraft des ganzen Teils mit Reglern.'],
   !h && ['<b class="itxt">◎</b>', 'Für den Shop', 'Preis eintragen und „Im Shop veröffentlichen“: landet sofort in der Mall. Entwürfe von Helfern wandern dabei in deinen Ordner.'],
   [svgI('ki'), 'Neu entwerfen', 'Beschreibung, bis zu 3 Referenzbilder, KI wählen (Schnell, Genauer, Mac), eigenes Bild hochladen oder ein Objekt aus der Galerie einfügen. Frühere KI-Bilder lassen sich wieder laden.'],
   ['<b class="itxt">✕</b>', 'Entwurf löschen', 'Kommt in „Zuletzt gelöscht“ und bleibt dort 30 Tage.'],
  ]],
  ['Gesten', [['<b class="itxt">✌</b>', 'Zwei Finger', 'Zoomen und verschieben.'], ['<b class="itxt">☝</b>', 'Langes Antippen', 'Markiert nichts, du kannst also ruhig im Bild malen.']]],
 ].map(([n, l]) => [n, l.filter(Boolean)]);
};
function infoAuf() {
 let el = $('infoov'); if (!el) return; el.hidden = false; document.body.style.overflow = 'hidden';
 const ic = x => x.startsWith('<') ? x : (typeof ICO !== 'undefined' && ICO[x] ? svgI(x) : '');
 el.innerHTML = `<div class="ohead"><h2>So funktionieren die Werkzeuge</h2><button class="pill ico" data-izu="1" aria-label="Schließen" title="Schließen"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
  <input class="iq" type="search" id="info-q" placeholder="Werkzeug suchen …" aria-label="Werkzeug suchen">
  ${INFO_SECT().map(([n, l]) => `<section class="isec"><h3>${esc(n)}</h3><div class="igrid">${l.map(([i, t, d]) => `<div class="iitem" data-q="${esc((t + ' ' + d).toLowerCase())}"><span class="iico">${ic(i)}</span><span><b>${esc(t)}</b><small>${esc(d)}</small></span></div>`).join('')}</div></section>`).join('')}`;
}
document.addEventListener('click', e => { const t = e.target.closest('#b-info,[data-izu]'); if (!t) { if (e.target.id === 'infoov') { e.target.hidden = true; document.body.style.overflow = ''; } return; }
 if (t.id === 'b-info') return infoAuf(); $('infoov').hidden = true; document.body.style.overflow = ''; });
document.addEventListener('input', e => { if (e.target.id !== 'info-q') return; const q = e.target.value.trim().toLowerCase();
 document.querySelectorAll('#infoov .iitem').forEach(i => i.hidden = !!q && !i.dataset.q.includes(q)); document.querySelectorAll('#infoov .isec').forEach(s => s.hidden = ![...s.querySelectorAll('.iitem')].some(i => !i.hidden)); });
