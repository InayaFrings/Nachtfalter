/* v1490 (Inaya: „alle Knöpfe mit derselben Funktion sollen überall gleich sein“): eine Funktion = ein Symbol. node werkzeug/pruef/knoepfe.cjs (vor jedem Veröffentlichen)
   [Funktion, richtiges Symbol, frühere Varianten]. Taucht eine Variante wieder auf, das richtige Symbol bzw. die Konstante nehmen (SEND_ICO Teilen, RP_SVG Reposten, CMV_ICO Kommentieren, HEART Gefällt mir, RE_ICO Antworten, SENDEN_ICO Senden, X_ICO Schließen, ZUR_ICO Zurück, TRASH_SVG Löschen). */
const L = [
 [
  "Löschen",
  "<path d=\"M4 7h16\"/><path d=\"M9 7V4.5h6V7\"/><path d=\"M6.5 7l1 13h9l1-13\"/><path d=\"M10 11v5.5M14 11v5.5\"/>",
  [
   "<path d=\"M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6\"/>",
   "<path d=\"M4 7h16\"/><path d=\"M9 7V4h6v3\"/><path d=\"M6 7l1 13h10l1-13\"/><path d=\"M10 11v6M14 11v6\"/>",
   "<path d=\"M4 7h16\"/><path d=\"M9 7V4h6v3\"/><path d=\"M6 7l1 13h10l1-13\"/>",
   "<path d=\"M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13\"/>",
   "<path d=\"M4 7h16M10 7V4.6h4V7M6.4 7l1 13h9.2l1-13M10.2 10.5v6.5M13.8 10.5v6.5\"/>",
   "<path d=\"M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13\"/>"
  ]
 ],
 [
  "Bearbeiten",
  "<path d=\"M4 20h4L19 9l-4-4L4 16z\"/><path d=\"M13.5 6.5l4 4\"/>",
  [
   "<path d=\"M4 20l4-1 11-11-3-3L5 16z\"/><path d=\"M14 6l3 3\"/>",
   "<path d=\"M4 20h4L19 9l-4-4L4 16z\"/><path d=\"M13.500 6.500l4 4\"/>",
   "<path d=\"M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z\"/><path d=\"M14.5 5.5l3 3\"/>"
  ]
 ],
 [
  "Speichern",
  "<path d=\"M12 4v11M7 10l5 5 5-5\"/><path d=\"M5 19h14\"/>",
  [
   "<path d=\"M12 4v11M7 10.5l5 5 5-5M5 20h14\"/>",
   "<path d=\"M12 4v11M7 10.500l5 5 5-5M5 20h14\"/>",
   "<path d=\"M12 4v11M7 10.5l5 5 5-5\"/><path d=\"M4.5 19.5h15\"/>"
  ]
 ],
 [
  "Schließen",
  "<path d=\"M6 6l12 12M18 6L6 18\"/>",
  [
   "<path d=\"M7 7l10 10M17 7L7 17\"/>",
   "<path d=\"M7 7l10 10M17 7 7 17\"/>"
  ]
 ],
 [
  "Senden",
  "<path d=\"M4 12h15M13 6l6 6-6 6\"/>",
  [
   "<path d=\"M5 12h13M13 6l6 6-6 6\"/>",
   "<path d=\"M12 19V5M6 11l6-6 6 6\"/>",
   "<path d=\"M12 19V5M5.5 11.5L12 5l6.5 6.5\"/>"
  ]
 ],
 [
  "Anhängen",
  "<path d=\"M12 5v14M5 12h14\"/>",
  [
   "<path d=\"M12 4v16M4 12h16\"/>"
  ]
 ],
 [
  "Abspielen",
  "<path d=\"M8 5v14l11-7z\"/>",
  [
   "<path d=\"M7 4.5v15l12.5-7.5z\"/>",
   "<path d=\"M8 5l11 7-11 7z\"/>",
   "<path d=\"M8 5.5v13l10.5-6.5z\"/>"
  ]
 ],
 [
  "Pause",
  "<path d=\"M7 5h4v14H7zM13 5h4v14h-4z\"/>",
  [
   "<path d=\"M7 5h3.5v14H7zM13.5 5H17v14h-3.5z\"/>",
   "<path d=\"M7.5 5.5h3v13h-3zM13.5 5.5h3v13h-3z\"/>",
   "<rect x=\"6.5\" y=\"5\" width=\"3.6\" height=\"14\" rx=\"1\"/><rect x=\"13.9\" y=\"5\" width=\"3.6\" height=\"14\" rx=\"1\"/>"
  ]
 ],
 [
  "Kamera",
  "<path d=\"M4 8h3l2-3h6l2 3h3v11H4z\"/><circle cx=\"12\" cy=\"13\" r=\"3.5\"/>",
  [
   "<path d=\"M3 8.5h4l1.6-2.5h6.8L17 8.5h4V19H3z\"/><circle cx=\"12\" cy=\"13.5\" r=\"3.6\"/><circle cx=\"12\" cy=\"13.5\" r=\"1.4\"/><path d=\"M5 6h2\"/>",
   "<path d=\"M4 8h3l2-2.5h6L17 8h3v11H4z\"/><circle cx=\"12\" cy=\"13\" r=\"3.5\"/>",
   "<path d=\"M4 8h3.500l1.500-2.500h6L16.500 8H20v11H4z\"/><circle cx=\"12\" cy=\"13\" r=\"3.400\"/>"
  ]
 ],
 [
  "Foto",
  "<rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2\"/><circle cx=\"9\" cy=\"10\" r=\"2\"/><path d=\"M21 16l-5-5-8 8\"/>",
  [
   "<rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2\"/><circle cx=\"9\" cy=\"10\" r=\"1.8\"/><path d=\"M4 17l5-4.5 4 3.5 3-2.5 4 3.5\"/>",
   "<rect x=\"3.500\" y=\"4.500\" width=\"17\" height=\"15\" rx=\"1.500\"/><circle cx=\"8.800\" cy=\"9.600\" r=\"1.700\"/><path d=\"M4 17l5-4.500 3.500 3 3.500-4 4.500 4.500\"/>",
   "<rect x=\"3.5\" y=\"5\" width=\"17\" height=\"14\" rx=\"2\"/><path d=\"M3.5 16l5-5 4 4 3-3 5 5\"/><circle cx=\"15.5\" cy=\"9\" r=\"1.4\"/>"
  ]
 ],
 [
  "Video",
  "<rect x=\"3\" y=\"6\" width=\"13\" height=\"12\" rx=\"2\"/><path d=\"M16 10l5-3v10l-5-3z\"/>",
  [
   "<rect x=\"3\" y=\"6\" width=\"13\" height=\"12\"/><path d=\"M16 10.5l5-3v9l-5-3z\"/><path d=\"M5.5 6V4.5M9.5 6V4.5M13.5 6V4.5M5.5 19.5V18M9.5 19.5V18M13.5 19.5V18\"/>"
  ]
 ],
 [
  "Suchen",
  "<circle cx=\"10.5\" cy=\"10.5\" r=\"6.5\"/><path d=\"M15.5 15.5L21 21\"/>",
  [
   "<circle cx=\"11\" cy=\"11\" r=\"6\"/><path d=\"M16 16l4.5 4.5\"/>",
   "<circle cx=\"10.5\" cy=\"10.5\" r=\"6.5\"/><path d=\"M15.5 15.5 21 21\"/>",
   "<circle cx=\"11\" cy=\"11\" r=\"6.5\"/><path d=\"M16 16l4.5 4.5\"/>"
  ]
 ],
 [
  "Schloss",
  "<rect x=\"5\" y=\"10.5\" width=\"14\" height=\"10\" rx=\"2\"/><path d=\"M8 10.5V7.5a4 4 0 0 1 8 0v3\"/>",
  [
   "<rect x=\"5\" y=\"11\" width=\"14\" height=\"10\" rx=\"2\"/><path d=\"M8 11V8a4 4 0 0 1 8 0v3\"/>",
   "<rect x=\"5\" y=\"10.5\" width=\"14\" height=\"10\" rx=\"1.5\"/><path d=\"M8 10.5V7.5a4 4 0 0 1 8 0v3\"/>",
   "<rect x=\"6\" y=\"11\" width=\"12\" height=\"9\" rx=\"2\"/><path d=\"M8.5 11V8a3.5 3.5 0 0 1 7 0v3\"/>"
  ]
 ],
 [
  "Link",
  "<path d=\"M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1\"/><path d=\"M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1\"/>",
  [
   "<path d=\"M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2\"/><path d=\"M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2\"/>",
   "<path d=\"M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1\"/><path d=\"M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1\"/>",
   "<path d=\"M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1\"/>"
  ]
 ],
 [
  "Reposten",
  "<path d=\"M20 12a8 8 0 0 1-13.7 5.7\"/><path d=\"M4 12a8 8 0 0 1 13.7-5.7\"/><path d=\"M17.9 2.6v3.9H14M6.1 21.4v-3.9H10\"/>",
  [
   "<path d=\"M17 3l4 4-4 4\"/><path d=\"M3 11V9a2 2 0 0 1 2-2h16\"/><path d=\"M7 21l-4-4 4-4\"/><path d=\"M21 13v2a2 2 0 0 1-2 2H3\"/>"
  ]
 ],
 [
  "Teilen",
  "<path d=\"M14 4.5l7 6.5-7 6.5\"/><path d=\"M21 11h-8.5A8.5 8.5 0 0 0 4 19.5\"/>",
  [
   "<path d=\"M21 3L10.2 13.8\"/><path d=\"M21 3l-6.8 18-4-7.2L3 9.8z\"/>",
   "<path d=\"M21 4L3 11l7 2 2 7z\"/><path d=\"M10 13l4-4\"/>"
  ]
 ],
 [
  "Mehr",
  "<circle cx=\"5\" cy=\"12\" r=\"1.6\"/><circle cx=\"12\" cy=\"12\" r=\"1.6\"/><circle cx=\"19\" cy=\"12\" r=\"1.6\"/>",
  [
   "<circle cx=\"5\" cy=\"12\" r=\"1.8\"/><circle cx=\"12\" cy=\"12\" r=\"1.8\"/><circle cx=\"19\" cy=\"12\" r=\"1.8\"/>",
   "<circle cx=\"5\" cy=\"12\" r=\"1.3\"/><circle cx=\"12\" cy=\"12\" r=\"1.3\"/><circle cx=\"19\" cy=\"12\" r=\"1.3\"/>",
   "<path d=\"M12 5.500v.010M12 12v.010M12 18.500v.010\"/>"
  ]
 ],
 [
  "Verschenken",
  "<path d=\"M4 10h16v10H4z\"/><path d=\"M3 7h18v3H3zM12 7v13\"/><path d=\"M12 7c-2-4-6-4-6-1.5S10 7 12 7zM12 7c2-4 6-4 6-1.5S14 7 12 7z\"/>",
  [
   "<rect x=\"3\" y=\"8\" width=\"18\" height=\"13\" rx=\"1.5\"/><path d=\"M3 12h18M12 8v13\"/><path d=\"M12 8C10 4 6 4 6 6.5S10 8 12 8zM12 8c2-4 6-4 6-1.5S14 8 12 8z\"/>"
  ]
 ],
 [
  "Ton an",
  "<path d=\"M4 9h4l5-4v14l-5-4H4z\"/><path d=\"M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12\"/>",
  [
   "<path d=\"M4 9.5h3.5L12 5v14l-4.5-4.5H4z\"/><path d=\"M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11\"/>"
  ]
 ],
 [
  "Ton aus",
  "<path d=\"M4 9h4l5-4v14l-5-4H4z\"/><path d=\"M17 9.5l5 5M22 9.5l-5 5\"/>",
  [
   "<path d=\"M4 9.5h3.5L12 5v14l-4.5-4.5H4z\"/><path d=\"M16 9.5l5 5M21 9.5l-5 5\"/>"
  ]
 ],
 [
  "Kopieren",
  "<rect x=\"8.5\" y=\"8.5\" width=\"11\" height=\"12\" rx=\"2\"/><path d=\"M15.5 8.5V5.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2\"/>",
  [
   "<rect x=\"8.5\" y=\"8.5\" width=\"11\" height=\"11\" rx=\"2.4\"/><path d=\"M15.5 8.5V6.4A1.9 1.9 0 0 0 13.6 4.5H6.4A1.9 1.9 0 0 0 4.5 6.4v7.2a1.9 1.9 0 0 0 1.9 1.9h2.1\"/>"
  ]
 ],
 [
  "Kommentieren",
  "<path d=\"M3.5 18.5v-7.6a8.5 7.6 0 0 1 17 0v1.6a5.5 5.5 0 0 1-5.5 5.5H9.2L4.5 21.5z\"/><path d=\"M8.5 10.5c1.2-1.4 2.4-1.4 3.5 0s2.3 1.4 3.5 0\"/>",
  []
 ],
 [
  "Person hinzufügen",
  "<circle cx=\"9\" cy=\"8\" r=\"3.2\"/><path d=\"M3 20c.6-3.6 3-5.6 6-5.6s5.4 2 6 5.6\"/><path d=\"M18.5 7.5v6M15.5 10.5h6\"/>",
  [
   "<circle cx=\"10\" cy=\"8\" r=\"4\"/><path d=\"M3 21c.7-4 3.4-6.5 7-6.5 1.6 0 3 .5 4.1 1.4\"/><path d=\"M18.5 14v7M15 17.5h7\"/>",
   "<circle cx=\"9\" cy=\"8.5\" r=\"3\"/><path d=\"M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5M18 8v6M15 11h6\"/>",
   "<circle cx=\"9.5\" cy=\"8\" r=\"3.6\"/><path d=\"M3 20c.4-4.2 3-6.4 6.5-6.4S15.600 15.800 16 20\"/><path d=\"M18.500 7.500v6M15.500 10.500h6\"/>",
   "<circle cx=\"10\" cy=\"8\" r=\"4\"/><path d=\"M3 20c.500-4 3.200-6 7-6 1.500 0 2.900.300 4 1M18.500 14v7M15 17.500h7\"/>"
  ]
 ],
 [
  "Mitteilungen",
  "<path d=\"M6 16V11a6 6 0 0 1 12 0v5l1.6 2H4.4z\"/><path d=\"M10 20.2a2.2 2.2 0 0 0 4 0\"/>",
  [
   "<path d=\"M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z\"/><path d=\"M10 20.5a2.2 2.2 0 0 0 4 0\"/>"
  ]
 ]
];
const fs = require('fs'), path = require('path'), h = fs.readFileSync(path.resolve(__dirname, '../../index.html'), 'utf8').split('\n'); let f = 0;
for (const [n, neu, alt] of L) { let k = 0; for (const a of alt) h.forEach((z, i) => { if (z.includes(a)) { k++; console.log('FALSCH ' + n + ': andere Fassung des Symbols in Zeile ' + (i + 1)); } }); if (!h.some(z => z.includes(neu))) { k++; console.log('FALSCH ' + n + ': Symbol fehlt'); } if (k) f++; else console.log('ok     ' + n); }
process.exit(f ? 1 : 0);
