/* Kopie von functions/pruef-regeln.js, nicht von Hand ändern (werkzeug/pruef/bau.mjs) */
/* Automatisch aus index.html erzeugt (werkzeug/pruef/bau.mjs), nicht von Hand ändern */
'use strict';
const tr = s => s, amOwner = false, me = () => null;
/* PRUEF1_START: wird von werkzeug/pruef/bau.mjs nach functions/pruef-regeln.js übernommen, App und Server prüfen also gleich */
/* v1472 (Inaya: „man soll im Generellen auf der Plattform keine Links teilen können, die mit Pornoseiten oder rassistischen Inhalten zusammenhängen“): linkBad(url) prüft Adresse und Pfad auf dem Gerät (auch in verschlüsselten Chats, dabei verlässt nichts das Gerät). Bei lnkIn(text) reicht auch „seite.de“ ohne https.
   LB_H = überall im Seitennamen, LB_T = nur als eigenes Stück davon, LB_P = Wortanfänge im Pfad (Suchbegriffe, Nutzernamen). Kurzlinks (bit.ly) verraten ihr Ziel nicht. */
const LB_H = /porn(?!ic)|hentai|xxx(?!l)|xvideos|xnxx|xhamster|redtube|youjizz|brazzers|chaturbate|stripchat|bongacam|livejasmin|spankbang|rule34|realitykings|bangbros|myfreecams|camsoda|cam4\.|manyvids|thothub|fapello|faphouse|tnaflix|mydirtyhobby|fetlife|coomer\.|kemono\.|simpcity|motherless\.|imagefap|sxyprn|thisvid|4tube|drtuber|nuvid|hclips|txxx|literotica|adultfriendfinder|joyclub|poppen\.|kaufmich\.|clips4sale|iwantclips|loyalfans|flirt4free|gelbooru|danbooru|e621\.|sexchat|sexcam|camsex|livesex|sexkontakt|sextreff|gangbang|blowjob|nacktbild|stormfront|dailystormer|vdare\.|amren\.|metapedia|altermedia|niggermania|chimpout|8kun|endchan|whitepower|nigger|faggot|judenwatch|kukluxklan/;
const LB_T = new Set(['sex','beeg','erome','kkk','porno','nude','nudes','escort','escorts','4chan','8chan','adult']);
const LB_P = ['porn','hentai','xvideos','xnxx','xhamster','chaturbate','blowjob','gangbang','sexchat','sexcam','nigger','nigga','faggot','kanake','judensau','untermensch','whitepower','heilhitler','siegheil','gaskammer','auslaenderraus'];
const LBC = new Map(); function linkBad(url){ const k = String(url || '').trim(); if (!k || k.length > 3000) return false; if (LBC.has(k)) return LBC.get(k); let b = false;
  try { const U = new URL(/^[a-z]+:\/\//i.test(k) ? k : 'https://' + k), h = U.hostname.toLowerCase(), h0 = h.replace(/(?<=[a-z])0(?=[a-z])/g, 'o').replace(/(?<=[a-z])[13](?=[a-z])/g, c => c === '1' ? 'i' : 'e');
    if (/(^|\.)(onlyfans|fansly)\.com$/.test(h)) b = !/^\/?(about|help|blog|brand|contact|privacy|terms|dmca)?\/?$/.test(U.pathname); /* die Plattform nennen geht, einzelne Angebote verlinken nicht */
    else b = LB_H.test(h + '.') || LB_H.test(h0 + '.') || /\.(xxx|porn|sex|adult|sexy|cam)$/.test(h) || h.split(/[.-]/).some(x => LB_T.has(x));
    if (!b) { let p = U.pathname + ' ' + U.search + ' ' + U.hash; try { p = decodeURIComponent(p.replace(/\+/g, ' ')); } catch {}
      b = p.split(/[^A-Za-zÄÖÜäöüß]+/).some(w => (w === w.toLowerCase() || w === w.toUpperCase() || /^[A-ZÄÖÜ][a-zäöüß]+$/.test(w)) && LB_P.some(q => w.toLowerCase().replace(/ä/g, 'ae').startsWith(q)));
      const in_ = (U.search + U.hash + U.pathname).match(/https?(?::|%3A)(?:\/|%2F){2}[^&\s]+/i); if (!b && in_) { let q = in_[0]; try { q = decodeURIComponent(q); } catch {} b = q !== k && linkBad(q); } } /* Weiterleitungen: ?url=https://… */
  } catch {} if (LBC.size > 800) LBC.clear(); LBC.set(k, b); return b; }
const LNK_RX = /(?:https?:\/\/|www\.)[^\s<>"']+|(?<![@\w.-])[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9-]+)*\.(?:com|net|org|de|at|ch|eu|tv|xxx|porn|info|biz|io|me|cc|co|ru|nl|fr|uk|us|app|link|club|live|cam|site|online|pw|gg|su|pl|to|ly|gl|red|top|xyz|vip|pro|chat|space|shop|store)(?![\w-])(?:\/[^\s<>"']*)?/gi, lnkIn = s => (String(s || '').match(LNK_RX) || []).some(linkBad), lnkZu = s => /\.[a-z]{2}|:\/\//i.test(s || '') && lnkIn(s) ? String(s).replace(LNK_RX, u => linkBad(u) ? tr('[Link gesperrt]') : u) : s;

/* PRUEF2_START */
/* v1254: Wortfilter für alles, was andere öffentlich oder im Freundeskreis sehen (Beiträge, Kommentare, Gästebuch, Storys, Profil, Namen, Gruppen, öffentliche Gruppenchats).
   Apple verlangt so einen Filter. Nur klare Beschimpfungen, Hass, Sexuelles und Aufrufe zur Selbstverletzung; „Tod“, „Blut“, „Scheiße“ usw. sind erlaubt.
   Verschlüsselte Chats werden nie geprüft. WF_W = ganze Wörter, WF_S = Wortanfänge, WF_P = Satzteile. */
const WF_W = new Set(['hure','huren','nutte','nutten','spast','spasti','spasten','mongo','transe','transen','tranny','fag','fags','spic','chink','chinks','kike','kikes','paki','pakis','cunt','cunts','whore','whores','slut','sluts','retard','retards','retarded','negro','kys','thinspo','proana','promia','nudes','nude','dickpic','dickpics','porn','cp18']);
const WF_S = ['nigger','nigga','neger','kanake','kanacke','schwuchtel','faggot','hurensohn','hurensoehn','hurentochter','fotze','schlampe','wichser','missgeburt','judensau','untermensch','porno','pornhub','xvideos','xnxx','xhamster','redtube','chaturbate','brazzers','stripchat','spankbang','schlitzaug','kameltreiber','kuemmeltuerk','ziegenfick','wetback','raghead','towelhead','porchmonkey','whitepower','rassenkrieg','nacktbild','nacktfoto','nacktvideo','sexting','sexchat','camsex','blowjob','penisbild','kinderporn','childporn'];
const WF_P = [/\bheil hitler\b/, /\bsieg heil\b/, /\bfick(t)? (dich|deine|euch)\b/, /\bbring (dich|euch) um\b/, /\b(toete|erhaeng|erschiess|ritz) dich\b/, /\bgeh sterben\b/, /\bkill (your ?self|urself)\b/, /\bcut your ?self\b/, /\b(schick|send)\w* (mir |me )?(nacktes|nackt|nude)\w*/, /\bana (coach|twin|buddy)\b/, /\bchild porn/, /\bpro ana\b/, /\bwhite power\b/, /\b(juden|auslaender|tuerken|muslime|schwarze) (raus|vergasen|ins gas)\b/, /\b(kill|gas) (all )?(the )?(jews|muslims|blacks|gays)\b/];
function wfNorm(t){ let x = String(t || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFKD').toLowerCase().replace(/[̀-ͯ​-‏]/g, '');
  x = x.replace(/https?:\/\/\S+/g, ' ').replace(/[a-z0-9@$!|]+/g, w => /[a-z]/.test(w) ? w.replace(/[@4]/g, 'a').replace(/3/g, 'e').replace(/1|[!|](?=[a-z])/g, 'i').replace(/0/g, 'o').replace(/[$5]/g, 's').replace(/7/g, 't') : w);
  x = x.replace(/([a-z])\1{2,}/g, '$1').replace(/[^a-z0-9]+/g, ' ').trim();
  return x.replace(/\b[a-z](?: [a-z]){3,}\b/g, m => m.replace(/ /g, '')); } /* „f o t z e“ */
/* v1465 (Inaya: „keine bösen Wörter und keine Drogen in Nutzernamen und Namen“): strenger als der Filter für Texte und auch mitten im Wort, gilt für Nutzername, Name, Gruppen- und Begleiternamen.
   v1467 (Inaya: „so wie man sich auf Insta nennen kann“): Kraftwörter wie bitch, fuck, sexy, nutte sind in Namen erlaubt; Drogen, Hass, Nazi, Pornografisches, Missbrauch und Selbstverletzung nicht. Instas eigene Wortliste ist nicht öffentlich.
   NM_S = überall im Namen, NM_T = nur als eigenes Wort (sonst träfe es harmlose Namen wie Kokosnuss oder Peacock), NM_R = mit Ausnahmen (Essex, Heroine …). Wer schon so heißt, behält den Namen, bis er ihn ändert. */
/* v1471: nach Inayas Kategorien */
const NM_S = [
  /* Sexuelles */ 'blowjob','porn','hentai','xvideos','xnxx','xhamster','redtube','youjizz','brazzers','chaturbate','stripchat','bongacam','livejasmin','spankbang','rule34','realitykings','bangbros','myfreecams','camsoda','manyvids','thothub','fapello','tnaflix','mydirtyhobby','fetlife','coomer','gangbang','masturb','sexchat','sexting','sexcam','sextreff','sexkontakt','sexdate','sexdienst','sexvideo','sexshop','camsex','telesex','livesex','gruppensex',
  /* Missbrauch */ 'kindersex','childsex','kidssex','teensex','minorsex','sexmitkind','vergewalt','paedo','pedophil','kinderfick','lolicon',
  /* Extremismus */ 'hitler','nsdap','neonazi','heilhit','siegheil','hakenkreuz','swastika','waffenss','holocaust','auschwitz','goebbels','himmler','kukluxklan','islamischerstaat','islamicstate','isisterror','daesh','alqaida','alkaida','alqaeda','taliban','hisbollah','hezbollah',
  /* Gewalt */ 'amoklauf','schoolshoot','massmurder','massenmord','massaker','massacre','genocide','voelkermord','terrorist','ichtoetedich',
  /* Drogen */ 'fentan','kokain','cocain','cannabis','marihuana','marijuana','amphetamin','crystalmeth','crystalmet','methhead','ketamin','ecstasy','xanax','mdma','tilidin','oxyco','percocet','lsdtrip','ganja','haschisch','crackhead','drugdeal','druglord','drugslord',
  /* Hass, nur extreme Beleidigungen */ 'nigger','nigga','kanak','schlitzaug','kameltreiber','ziegenfick','kuemmeltuerk','kummelturk','polacke','wetback','raghead','towelhead','porchmonkey','junglebunny','whitepower','whitepride','whitesuprem','rassenkrieg','racewar','auslaenderraus','auslanderraus','judenraus','tuerkenraus','turkenraus','gaskammer','schwuchtel','faggot','tranny','zigeuner','judensau','untermensch','missgeburt','hurensohn','fotze','chingchong',
  /* Selbstverletzung */ 'suizid','suicid','selbstmord','selfharm','thinspo',
  /* Betrug und Phishing */ 'phishing','scammer','freecoins','gratiscoins','coinhack','coinshack','coinsgenerator','coingenerator','freemoney','gratisgeld','schnellesgeld','geldverdoppel','bitcoininvest','cryptoinvest','kreditkarte','creditcard','passwortreset','passwordreset','accountverif','kontoverif'];
const NM_T = new Set(['rape','pedo','beeg','erome', 'nazi','nazis','kkk', 'meth','koks','lsd','xan','xans','drugs',
  'behindert','spast','spasti','mongo','retard','negro','cunt','fag','fags','spic','chink','kike','paki','gook','beaner','darkie', 'kys','proana','promia']);
/* Mehrdeutige Wörter zählen nur im Zusammenhang (Inaya: „da kommt es immer auf den Kontext an“): [Wörter, was dazukommen muss] */
const NM_LEUTE = ['you','yourself','everyone','people','them','jew','jews','muslim','muslims','gay','gays','black','blacks','women','kids','children','juden','muslime','schwule','frauen','kinder','auslaender','auslander','tuerken','turken'],
  NM_HANDEL = ['sell','seller','selling','sale','buy','shop','plug','deal','dealer','delivery','order','verkauf','verkaufe','verkaeufer','kaufen','ticker','taxi','telegram','dm','lieferung'],
  NM_LUST = ['chat','cam','live','free','gratis','kostenlos','treff','treffen','suche','video','videos','dm','sell','seller','selling','verkauf','verkaufe','kaufen','buy','send','sende','leak','leaks','telegram','link','kids','kinder','teen','teens','child'];
const NM_K = [[['kill','kills','killing','murder','murders','toete','toetet'], NM_LEUTE], [['weed','crack','hasch','drug','droge','kiffen','pillen','pills','gras'], NM_HANDEL], [['sex','nude','nudes','anal','milf','cock'], NM_LUST], [['onlyfan','onlyfans','fansly'], ['my','mein','meine','meins','link','sub','subs','dm','girl','girls','model','free','gratis','leak','leaks','buy','vip','queen','baby','creator','promo','hot']], [['isis','is'], ['terror','state','staat','soldier','soldat','kaempfer','kampfer','fighter','jihad','dschihad','kalifat','caliphate']]];
/* Dagegen sein ist erlaubt: „gegen.nazis“, „no.drugs“ */
const NM_ANTI = /(^|[^a-z])(anti|gegen|against|no|kein|keine|stop|fck|fuck|ohne)[^a-z]*(nazis?|drogen|drugs?)(?![a-z])/g;
const NM_R = [/heroin(?!e)/, /(?<!hy|an)drogen/, /1488/, /(?<!the)rapist/, /(?<!arze|woh)neger/];
/* So tun, als wäre man Noctibat oder ein anderer Dienst (nur Nutzername und Name, nicht Gruppen und Begleiter; die Owner darf es) */
const NM_IS = ['noctibat','noctibet','administrator','kundenservice','kundendienst','helpdesk'], NM_IT = new Set(['admin','admins','noctiteam']), NM_RES = new Set(['admin','administrator','moderator','mod','support','staff','system','official','offiziell','owner','team','security','sicherheit','hilfe','help']);
/* Markennamen sind erlaubt, nur nicht zusammen mit Support, Team, offiziell … („instagram.support“) */
const NM_MARK = ['instagram','insta','tiktok','snapchat','facebook','whatsapp','youtube','apple','appstore','google','playstore','paypal','stripe','discord'], NM_AMT = ['support','help','hilfe','team','official','offiziell','security','sicherheit','admin','verify','verifizierung','service'];
function nmBad(s, kurz){ s = String(s || '').toLowerCase().replace(NM_ANTI, '$1'); const x = wfNorm(s), j = x.replace(/ /g, ''), roh = String(s || '').normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, ''), rj = roh.replace(/[^a-z0-9]/g, ''); if (!j && !rj) return false;
  const eng = v => v.replace(/([a-z])\1+/g, '$1'), J = [j, rj, rj.replace(/[0-9]/g, '')]; /* „fuuuck“, „f.u.c.k“, „w33d“ */
  if (NM_S.some(k => J.some(v => v.includes(k)) || (k.length > 3 && !/(.)\1/.test(k) && eng(j).includes(k))) || NM_R.some(q => J.some(v => q.test(v)))) return true;
  const W = [...x.split(' '), ...roh.split(/[^a-z]+/)]; if (W.some(w => NM_T.has(w) || w === 'xxx') || j === 'is') return true;
  if (NM_K.some(([A, B]) => A.some(w => W.includes(w) && B.some(c => W.includes(c)) || w !== 'is' && B.some(c => j === w + c || W.includes(w + c) || c.length > 3 && W.includes(c + w))))) return true;
  return !kurz && !amOwner && (NM_IS.some(k => J.some(v => v.includes(k))) || W.some(w => NM_IT.has(w)) || NM_RES.has(j) || NM_MARK.some(m => NM_AMT.some(x => j.includes(m + x) || W.includes(m) && W.includes(x)))); }
const NM_NO = 'Dieser Name ist nicht erlaubt. Bitte nimm einen ohne Sexuelles, Gewalt, Drogen, Hass oder Betrug, und gib dich nicht als Noctibat aus.';
const nmEigen = v => { const u = me(), x = String(v || '').trim().toLowerCase().replace(/^@/, ''); return !!u && !!x && (x === (u.handle || '').toLowerCase() || x === (u.name || '').trim().toLowerCase()); };
function wfBad(t, name){ const x = wfNorm(t); if (!x) return !!name && nmBad(t, name === 2); if (WF_P.some(r => r.test(x))) return true; if (name) return nmBad(t, name === 2);
  if (x.split(' ').some(w => WF_W.has(w) || WF_S.some(k => w.startsWith(k)))) return true;
  return false; }
/* Texte mit schweren Themen: Beitrag bekommt „Sensibler Inhalt“ */
const SEN_TXT = /\b(triggerwarnung|trigger ?warning|suizid\w*|suicid\w*|selbstmord\w*|selbstverletz\w*|self ?harm\w*|magersucht\w*|anorexi\w*|bulimi\w*|vergewaltig\w*|sexueller? missbrauch\w*|sexual (abuse|assault)|fehlgeburt\w*|miscarriage)\b|^\s*(tw|cw)\s*[:!]/i;

module.exports = {wfNorm, wfBad, nmBad, linkBad, lnkIn, LNK_RX, SEN_TXT};
