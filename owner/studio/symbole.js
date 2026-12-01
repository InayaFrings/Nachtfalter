/* Symbole der Reiter, gleich wie in Noctibat (TABI in index.html, v1133). Bei neuen Symbolen dort und hier gleich halten. */
const SYM = {
"kleid": "<path d=\"M9.2 2.4 8.6 6Q12 8.4 15.4 6l-.6-3.6\"/><path d=\"M8.6 6v4.4L3.8 19.6q2 2 4.2.8 2 1.4 4 .2 2 1.2 4-.2 2.2 1.2 4.2-.8L15.4 10.4V6\"/><path d=\"M8.6 10.4h6.8\"/><path d=\"M12 10.4l-1.5-1v2zM12 10.4l1.5-1v2z\" fill=\"currentColor\"/><path d=\"M10.4 12.4 9 19.4M13.6 12.4l1.4 7\" opacity=\".5\"/>",
"ober": "<path d=\"M8.6 3.5 4 6l-1.6 4 3.1 1.3 1-1.6v10.8h11v-10.8l1 1.6 3.1-1.3L20 6l-4.6-2.5Q12 6.2 8.6 3.5z\"/>",
"jacke": "<path d=\"M8.3 3 4 5.6 2.6 20H6l.6-9.5V21h10.8V10.5L18 20h3.4L20 5.6 15.7 3\"/><path d=\"M8.3 3 12 11.2 15.7 3\"/><path d=\"M12 11.2V21\"/><circle cx=\"13.4\" cy=\"14\" r=\".7\" fill=\"currentColor\"/><circle cx=\"13.4\" cy=\"17.5\" r=\".7\" fill=\"currentColor\"/>",
"rock": "<path d=\"M7.6 4h8.8l4 15q-8.4 2.6-16.8 0z\"/><path d=\"M7.4 7h9.2\"/><path d=\"M10.4 7 9 19.8M13.6 7l1.4 12.8\" opacity=\".55\"/>",
"hose": "<path d=\"M6.2 3h11.6l1.2 18h-5l-2-11-2 11H5z\"/><path d=\"M6.1 6h11.8\"/><path d=\"M12 6v4\"/>",
"beine": "<path d=\"M7 2.5h10v3.8l-1.2 12.4q1.6.6 2.4 2.8h-5.4l-.6-11.4h-.4l-.6 11.4H5.8q.8-2.2 2.4-2.8L7 6.3z\"/><path d=\"M7 4.6h10\"/><path d=\"M8.2 14.2q1.3.6 2.6 0M13.2 14.2q1.3.6 2.6 0M8.4 16.2q1.2.6 2.4 0M13.2 16.2q1.2.6 2.4 0\" opacity=\".6\"/>",
"shoes": "<path d=\"M6.5 2.5h6.6v10.6l5.4 3.1q2.6 1.4 2.6 3.8H4.5V14z\"/><path d=\"M4.5 17.6h16.4\"/><path d=\"M13.1 5.6h-3M13.1 8.6h-3M13.1 11.6h-3\" opacity=\".65\"/>",
"hacc": "<path d=\"M3.4 16.4C3.4 10.4 6.6 6.8 11 6.8s7.6 3.4 7.6 9.4\"/><path d=\"M3.4 16.4h15.2q2.8 0 3.6 1.4-1 1.2-4.2 1.2H11\"/><path d=\"M11 6.8q-1.8 4.2-1.4 9.6M11 6.8q2.4 4.2 2.6 9.6\" opacity=\".55\"/><circle cx=\"11\" cy=\"6.3\" r=\".9\" fill=\"currentColor\"/>",
"back": "<g transform=\"translate(12 12) scale(1.25) translate(-12 -12)\" stroke-width=\"1.25\"><g transform=\"rotate(45 12 12)\"><rect x=\"3\" y=\"9.6\" width=\"18\" height=\"2.8\" rx=\".9\"/><path d=\"M4.6 12.4v2.6M6.4 12.4v2.6M8.2 12.4v2.6M10 12.4v2.6M11.8 12.4v2.6M13.6 12.4v2.6M15.4 12.4v2.6M17.2 12.4v2.6M19 12.4v2.6\"/></g><g transform=\"rotate(45 12 12)\"><circle cx=\"9.7\" cy=\"19.4\" r=\"2\"/><circle cx=\"14.3\" cy=\"19.4\" r=\"2\"/><path d=\"M10.6 17.6 13.4 3.2M13.4 17.6 10.6 3.2\"/><circle cx=\"12\" cy=\"11\" r=\".8\" fill=\"currentColor\"/></g></g>",
"beard": "<path d=\"M4.2 4.8v5.2q0 9.2 7.8 11.2 7.8-2 7.8-11.2V4.8q-1 4.2-4 5.2-2-1.6-3.8-1.6T8.2 10q-3-1-4-5.2z\"/><path d=\"M10 14h4\"/>",
"eyeform": "<path d=\"M2.4 12q9.6-9.8 19.2 0-9.6 9.8-19.2 0z\"/><circle cx=\"12\" cy=\"12\" r=\"3.3\"/><circle cx=\"12\" cy=\"12\" r=\"1.3\" fill=\"currentColor\"/>",
"face": "<path d=\"M9 21.2V12.4h6v8.8z\"/><path d=\"M9.6 12.4V9.2l2.6-5.2 2.2 2.8v5.6\"/><path d=\"M9 15.4h6\"/>",
"mascara": "<g transform=\"rotate(35 12 12)\"><path d=\"M12 1.6v7.2\"/><path d=\"M10.5 2.6h3M10.2 4h3.6M10.2 5.4h3.6M10.2 6.8h3.6M10.6 8.2h2.8\" stroke-width=\"1.2\"/><path d=\"M10.2 9.4h3.6v1.8h-3.6z\"/><rect x=\"9.2\" y=\"11.2\" width=\"5.6\" height=\"11\" rx=\"1.4\"/><path d=\"M9.2 14.4h5.6\" opacity=\".6\"/></g>",
"kette": "<path d=\"M3.8 3q1.2 10 8.2 11 7-1 8.2-11\"/><path d=\"M12 14v1.4\"/><path d=\"M12 15.4v6M9.6 17.6h4.8\"/>",
"pierc": "<g transform=\"rotate(180 12 12)\"><path d=\"M10.2 7.6a6 6 0 1 0 3.6 0\"/><circle cx=\"12\" cy=\"7.3\" r=\"1.9\" fill=\"currentColor\"/></g>",
"guertel": "<path d=\"M2 9.2h20v5.6H2z\"/><rect x=\"9\" y=\"7.6\" width=\"6\" height=\"8.8\" rx=\"1.2\"/><path d=\"M11 12h3.2\"/>",
"tasche": "<path d=\"M5 9h14l-1.2 12H6.2z\"/><path d=\"M9 9V7a3 3 0 0 1 6 0v2\"/><path d=\"M9.5 13.5h5\" opacity=\".55\"/>",
"zub": "<path d=\"M9 5.6l1.6 4.8 4.8 1.6-4.8 1.6L9 18.4l-1.6-4.8L2.6 12l4.8-1.6z\"/><path d=\"M17.6 2.8l.8 2.4 2.4.8-2.4.8-.8 2.4-.8-2.4-2.4-.8 2.4-.8z\"/><path d=\"M17.6 21.2l-3.2-3a1.7 1.7 0 0 1 2.4-2.4l.8.8.8-.8a1.7 1.7 0 0 1 2.4 2.4z\"/>",
"m_sofa": "<path d=\"M5.2 10.2V7.6Q5.2 6 6.8 6h10.4q1.6 0 1.6 1.6v2.6\"/><path d=\"M3.6 10.2q1.6 0 1.6 1.6V14h13.6v-2.2q0-1.6 1.6-1.6t1.6 1.6V17H2v-5.2q0-1.6 1.6-1.6z\"/><path d=\"M4.4 17v2.4M19.6 17v2.4\"/>",
"b_hut": "<circle cx=\"12\" cy=\"15.4\" r=\"6\"/><path d=\"M7 12.2 6.2 8.2l3.6 2.4M17 12.2l.8-4-3.6 2.4\"/><path d=\"M8.8 9.6h6.4M10.2 9.6V4.8h3.6v4.8\"/><circle cx=\"9.9\" cy=\"15.6\" r=\".7\" fill=\"currentColor\"/><circle cx=\"14.1\" cy=\"15.6\" r=\".7\" fill=\"currentColor\"/>",
"b_hals": "<circle cx=\"12\" cy=\"10\" r=\"6\"/><path d=\"M7 6.8 6.2 2.8l3.6 2.4M17 6.8l.8-4-3.6 2.4\"/><path d=\"M6.4 16.6q5.6 2.8 11.2 0\" stroke-width=\"2.4\"/><circle cx=\"12\" cy=\"20\" r=\"1.6\"/><circle cx=\"9.9\" cy=\"10.2\" r=\".7\" fill=\"currentColor\"/><circle cx=\"14.1\" cy=\"10.2\" r=\".7\" fill=\"currentColor\"/>"
};
