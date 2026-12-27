# Noctibat: alle E-Mail-Vorlagen für Firebase Authentication bauen (v1017, alle vier seit 24.12.2026).
# Aufruf: python3 firebase/build-mails.py  → schreibt firebase/email-<art>[-en|-2sprachig].html
# Einspielen: Firebase-Konsole → Authentication → Vorlagen → (Art) → Stift → Nachricht = alles ab der ersten <table>-Zeile.
# Firebase hat je Art nur EINE Vorlage für alle Sprachen, darum gilt die Fassung -2sprachig. Absender noreply@noctibat.com, Antwort an info@noctibat.com.
# Platzhalter von Firebase: %DISPLAY_NAME%, %EMAIL%, %LINK%, %APP_NAME%, dazu %NEW_EMAIL% (geändert) und %SECOND_FACTOR% (Zwei-Faktor). Bilder liegen auf noctibat.com/pwa/mail/.
import os
IMG = 'https://www.noctibat.com/pwa/mail/'
F = "font-family:Arial,Helvetica,sans-serif"
SERIF = "font-family:Georgia,'Times New Roman',serif"
T = {
 'verify': {
  'de': dict(subj='Bestätige deine E-Mail für Noctibat', hi='Hey %DISPLAY_NAME%,', h='Nur noch ein Klick', p1='Bestätige kurz, dass diese E-Mail-Adresse wirklich dir gehört. So kannst du dein Konto jederzeit zurückholen, falls du dein Passwort vergisst.', btn='E-Mail bestätigen', info='Nur wer Zugriff auf dieses Postfach hat, kann den Link öffnen.', alt='Der Knopf geht nicht? Dann öffne diesen Link:', no='Das warst nicht du? Dann ignorier diese E-Mail einfach. Ohne Bestätigung passiert nichts.', foot='Noctibat · ein Ort für Freunde'),
  'en': dict(subj='Confirm your email for Noctibat', hi='Hey %DISPLAY_NAME%,', h='Just one more click', p1='Please confirm that this email address really belongs to you. That way you can always get your account back if you forget your password.', btn='Confirm email', info='Only someone with access to this inbox can open the link.', alt='Button not working? Open this link instead:', no='Wasn’t you? Just ignore this email. Nothing happens without confirmation.', foot='Noctibat · a place for friends'),
  'img': 'hero-verify.jpg'},
 'passwort': {
  'de': dict(subj='Dein neues Passwort für Noctibat', hi='Hey %DISPLAY_NAME%,', h='Zeit für ein neues Passwort', p1='Jemand, hoffentlich du, möchte das Passwort für dein Noctibat-Konto <b style="color:#ffffff">%EMAIL%</b> ändern. Tipp auf den Knopf und such dir ein neues aus.', btn='Neues Passwort festlegen', info='Der Link gilt eine Stunde und funktioniert nur einmal.', alt='Der Knopf geht nicht? Dann öffne diesen Link:', no='Das warst nicht du? Dann ignorier diese E-Mail einfach. Dein Passwort bleibt, wie es ist.', foot='Noctibat · ein Ort für Freunde'),
  'en': dict(subj='Your new password for Noctibat', hi='Hey %DISPLAY_NAME%,', h='Time for a new password', p1='Someone, hopefully you, wants to change the password for your Noctibat account <b style="color:#ffffff">%EMAIL%</b>. Tap the button and pick a new one.', btn='Set new password', info='The link works for one hour and only once.', alt='Button not working? Open this link instead:', no='Wasn’t you? Just ignore this email. Your password stays the same.', foot='Noctibat · a place for friends'),
  'img': 'hero-reset.jpg'},
 'wechsel': {
  'de': dict(subj='Bestätige deine neue E-Mail für Noctibat', hi='Hey %DISPLAY_NAME%,', h='Neue Adresse, gleiche Fledermaus', p1='Du möchtest dein Noctibat-Konto auf <b style="color:#ffffff">%EMAIL%</b> umstellen. Bestätige kurz, dass diese Adresse dir gehört, dann ist sie eingetragen.', btn='Neue E-Mail bestätigen', info='Bis dahin bleibt deine alte Adresse eingetragen.', alt='Der Knopf geht nicht? Dann öffne diesen Link:', no='Das warst nicht du? Dann ignorier diese E-Mail einfach. Ohne Bestätigung ändert sich nichts.', foot='Noctibat · ein Ort für Freunde'),
  'en': dict(subj='Confirm your new email for Noctibat', hi='Hey %DISPLAY_NAME%,', h='New address, same bat', p1='You want to switch your Noctibat account to <b style="color:#ffffff">%EMAIL%</b>. Confirm that this address belongs to you and it’s set.', btn='Confirm new email', info='Until then your old address stays in place.', alt='Button not working? Open this link instead:', no='Wasn’t you? Just ignore this email. Nothing changes without confirmation.', foot='Noctibat · a place for friends'),
  'img': 'hero-verify.jpg'},
 'code': {
  'de': dict(subj='Dein Noctibat-Code: %CODE%', hi='Hey %DISPLAY_NAME%,', h='Verifiziere deine E-Mail', p1='Gib diesen Code auf Noctibat ein. Damit bestätigst du, dass die Adresse <b style="color:#ffffff">%EMAIL%</b> wirklich dir gehört, und kannst loslegen.', info='Der Code gilt 10 Minuten und funktioniert nur einmal.', alt='Gib den Code niemandem weiter, auch nicht, wenn jemand sagt, er sei von Noctibat. Wir fragen dich nie danach.', no='Das warst nicht du? Dann ignorier diese E-Mail einfach. Ohne den Code passiert nichts.', foot='Noctibat · ein Ort für Freunde'),
  'en': dict(subj='Your Noctibat code: %CODE%', hi='Hey %DISPLAY_NAME%,', h='Verify your email', p1='Enter this code on Noctibat. It confirms that the address <b style="color:#ffffff">%EMAIL%</b> really belongs to you, and you can get started.', info='The code is valid for 10 minutes and works only once.', alt='Don’t share the code with anyone, even if they say they’re from Noctibat. We will never ask you for it.', no='Wasn’t you? Just ignore this email. Nothing happens without the code.', foot='Noctibat · a place for friends'),
  'img': 'hero-verify.jpg'},
 'loeschen': {
  'de': dict(subj='Code zum Löschen deines Kontos: %CODE%', hi='Hey %DISPLAY_NAME%,', h='Du willst dein Konto löschen', p1='Gib diesen Code auf Noctibat ein. Danach werden dein Konto <b style="color:#ffffff">%EMAIL%</b> und alles, was dazugehört, für immer gelöscht.', info='Der Code gilt 10 Minuten und funktioniert nur einmal.', alt='Gib den Code niemandem weiter, auch nicht, wenn jemand sagt, er sei von Noctibat. Wir fragen dich nie danach.', no='Das warst nicht du? Dann kennt jemand dein Passwort. Ohne den Code passiert nichts, such dir aber gleich ein neues Passwort aus.', foot='Noctibat · ein Ort für Freunde'),
  'en': dict(subj='Code to delete your account: %CODE%', hi='Hey %DISPLAY_NAME%,', h='You want to delete your account', p1='Enter this code on Noctibat. After that your account <b style="color:#ffffff">%EMAIL%</b> and everything in it will be deleted forever.', info='The code is valid for 10 minutes and works only once.', alt='Don’t share the code with anyone, even if they say they’re from Noctibat. We will never ask you for it.', no='Wasn’t you? Then someone knows your password. Nothing happens without the code, but please pick a new password right away.', foot='Noctibat · a place for friends'),
  'img': 'hero-verify.jpg'},
 'hinweis': {
  'de': dict(subj='Deine E-Mail-Adresse bei Noctibat wurde geändert', hi='Hey %DISPLAY_NAME%,', h='Du hast eine neue Adresse', p1='Dein Noctibat-Konto gehört jetzt zu einer anderen E-Mail-Adresse. Melde dich ab sofort damit an. Warst du das, musst du nichts weiter tun.', info='Diese Nachricht geht zur Sicherheit an deine alte Adresse.', alt='', no='Hast du die Adresse nicht selbst geändert? Dann antworte sofort auf diese E-Mail, wir helfen dir.', foot='Noctibat · ein Ort für Freunde'),
  'en': dict(subj='Your Noctibat email address was changed', hi='Hey %DISPLAY_NAME%,', h='You have a new address', p1='Your Noctibat account now belongs to a different email address. Use it to log in from now on. If that was you, there is nothing else to do.', info='For your safety, this message goes to your old address.', alt='', no='Didn’t change the address yourself? Reply to this email right away and we will help you.', foot='Noctibat · a place for friends'),
  'img': 'hero-verify.jpg'},
 'geaendert': {
  'de': dict(subj='Deine E-Mail-Adresse bei Noctibat wurde geändert', hi='Hey %DISPLAY_NAME%,', h='Du hast eine neue Adresse', p1='Dein Noctibat-Konto gehört jetzt zu <b style="color:#ffffff">%NEW_EMAIL%</b>. Melde dich ab sofort damit an. Warst du das, musst du nichts weiter tun.', btn='Das war ich nicht', info='Der Knopf trägt deine alte Adresse wieder ein.', alt='Der Knopf geht nicht? Dann öffne diesen Link:', no='Hast du die Adresse nicht selbst geändert? Dann hol dir mit dem Knopf dein Konto zurück und such dir danach gleich ein neues Passwort aus.', foot='Noctibat · ein Ort für Freunde'),
  'en': dict(subj='Your Noctibat email address was changed', hi='Hey %DISPLAY_NAME%,', h='You have a new address', p1='Your Noctibat account now belongs to <b style="color:#ffffff">%NEW_EMAIL%</b>. Use it to log in from now on. If that was you, there is nothing else to do.', btn='That wasn’t me', info='The button brings back your old address.', alt='Button not working? Open this link instead:', no='Didn’t change the address yourself? Use the button to get your account back, then pick a new password right away.', foot='Noctibat · a place for friends'),
  'img': 'hero-verify.jpg'},
 'zweifaktor': {
  'de': dict(subj='Zwei-Faktor-Anmeldung für Noctibat ist an', hi='Hey %DISPLAY_NAME%,', h='Doppelt abgeschlossen', p1='Dein Noctibat-Konto ist jetzt zusätzlich mit <b style="color:#ffffff">%SECOND_FACTOR%</b> geschützt. Warst du das, musst du nichts weiter tun.', btn='Das war ich nicht', info='Der Knopf schaltet diese zweite Sicherung wieder aus.', alt='Der Knopf geht nicht? Dann öffne diesen Link:', no='Hast du das nicht selbst eingestellt? Dann tipp auf den Knopf und such dir danach gleich ein neues Passwort aus.', foot='Noctibat · ein Ort für Freunde'),
  'en': dict(subj='Two-factor login for Noctibat is on', hi='Hey %DISPLAY_NAME%,', h='Double locked', p1='Your Noctibat account is now also protected with <b style="color:#ffffff">%SECOND_FACTOR%</b>. If that was you, there is nothing else to do.', btn='That wasn’t me', info='The button turns this second lock off again.', alt='Button not working? Open this link instead:', no='Didn’t set this up yourself? Tap the button, then pick a new password right away.', foot='Noctibat · a place for friends'),
  'img': 'hero-reset.jpg'},
}
HILFE = {'de': 'Fragen? Antworte einfach auf diese E-Mail.', 'en': 'Questions? Just reply to this email.'}
def codeblock(t, top=True): # E-Mails ohne Knopf: Code zum Eintippen ('code') bzw. nur Hinweis ('hinweis')
    kasten = f'''      <tr><td align="center" style="padding:0 24px 16px">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" bgcolor="#f4f2ee" style="border-radius:6px;border:3px double #0a0a0b;padding:16px 14px 16px 26px;font-family:'Courier New',Courier,monospace;font-size:38px;line-height:1.1;font-weight:bold;letter-spacing:12px;color:#0a0a0b;white-space:nowrap">%CODE%</td></tr></table>
      </td></tr>
''' if '%CODE%' in t['subj'] else ''
    warn = f'''      <tr><td style="padding:0 32px 26px;{F}">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#0f0e11;border:1px solid #2c2832;border-radius:6px"><tr><td style="padding:14px 16px">
          <p style="margin:0;font-size:14px;line-height:1.55;color:#c9c5ce">{t['alt']}</p>
        </td></tr></table>
      </td></tr>
''' if t['alt'] else ''
    return f'''      <tr><td style="padding:{'30' if top else '34'}px 32px 6px;{F};color:#f4f2ee">
        <p style="margin:0 0 8px;font-size:13px;line-height:1.4;color:#b8b4bd;letter-spacing:.14em;text-transform:uppercase;font-weight:bold">{t['hi']}</p>
        <h1 style="margin:0 0 16px;{SERIF};font-size:32px;line-height:1.2;font-weight:normal;color:#ffffff">{t['h']}</h1>
        <p style="margin:0 0 26px;font-size:17px;line-height:1.6;color:#e6e2ea">{t['p1']}</p>
      </td></tr>
{kasten}      <tr><td align="center" style="padding:0 32px 26px;{F}">
        <p style="margin:0;font-size:14px;line-height:1.5;color:#9a96a0">{t['info']}</p>
      </td></tr>
{warn}      <tr><td style="padding:18px 32px 26px;border-top:1px solid #2c2832;{F}">
        <p style="margin:0;font-size:15px;line-height:1.6;color:#c9c5ce">{t['no']}</p>
      </td></tr>'''
def block(t, top=True):
    if 'btn' not in t: return codeblock(t, top)
    return f'''      <tr><td style="padding:{'30' if top else '34'}px 32px 6px;{F};color:#f4f2ee">
        <p style="margin:0 0 8px;font-size:13px;line-height:1.4;color:#b9a6e8;letter-spacing:.14em;text-transform:uppercase;font-weight:bold">{t['hi']}</p>
        <h1 style="margin:0 0 16px;{SERIF};font-size:32px;line-height:1.2;font-weight:normal;color:#ffffff">{t['h']}</h1>
        <p style="margin:0 0 26px;font-size:17px;line-height:1.6;color:#e6e2ea">{t['p1']}</p>
      </td></tr>
      <tr><td align="center" style="padding:0 32px 22px">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" bgcolor="#f4f2ee" style="border-radius:999px;box-shadow:0 0 0 6px rgba(244,242,238,.08)">
          <a href="%LINK%" style="display:inline-block;padding:18px 28px;{F};font-size:17px;font-weight:bold;line-height:1.2;color:#0a0a0b;text-decoration:none;border-radius:999px">{t['btn']}&nbsp;&rarr;</a>
        </td></tr></table>
      </td></tr>
      <tr><td align="center" style="padding:0 32px 26px;{F}">
        <p style="margin:0;font-size:14px;line-height:1.5;color:#9a96a0">{t['info']}</p>
      </td></tr>
      <tr><td style="padding:0 32px 26px;{F}">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#0f0e11;border:1px solid #2c2832;border-radius:14px"><tr><td style="padding:14px 16px">
          <p style="margin:0 0 6px;font-size:13px;line-height:1.5;color:#9a96a0">{t['alt']}</p>
          <p style="margin:0;font-size:13px;line-height:1.5;word-break:break-all"><a href="%LINK%" style="color:#d8c8ff;text-decoration:underline">%LINK%</a></p>
        </td></tr></table>
      </td></tr>
      <tr><td style="padding:18px 32px 26px;border-top:1px solid #2c2832;{F}">
        <p style="margin:0;font-size:15px;line-height:1.6;color:#c9c5ce">{t['no']}</p>
      </td></tr>'''
def mail(kind, langs, comment):
    k = T[kind]; t0 = k[langs[0]]
    rows = block(k[langs[0]])
    for l in langs[1:]:
        rows += f'''
      <tr><td align="center" style="padding:6px 32px 0;{F};font-size:12px;letter-spacing:.2em;color:#6f6a76">&#10022; ENGLISH &#10022;</td></tr>
''' + block(k[l], False)
    foot = t0['foot']
    hilfe = '<br>'.join(HILFE[l] for l in langs)
    pre = k[langs[0]]['info'] # Vorschautext in der Postfach-Liste
    return f'''<!-- {comment}
     Betreff: {' / '.join(k[l]['subj'] for l in langs)} · Absendername: Noctibat
     Gebaut mit firebase/build-mails.py (nicht von Hand ändern). -->
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#0a0a0b">{pre}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#0a0a0b" style="background:#0a0a0b;margin:0;padding:0">
  <tr><td align="center" style="padding:28px 12px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#141216" style="max-width:560px;background:#141216;border:1px solid #2c2832;border-radius:22px;overflow:hidden">
      <tr><td align="center" background="{IMG}banner.png" bgcolor="#141216" style="background:#141216 url('{IMG}banner.png') center/cover;padding:22px 20px 18px">
        <img src="{IMG}logo.png" width="170" alt="Noctibat" style="display:block;width:170px;max-width:55%;height:auto;border:0">
      </td></tr>
      <tr><td style="padding:0;line-height:0;font-size:0"><img src="{IMG}{k['img']}" width="560" alt="" style="display:block;width:100%;max-width:560px;height:auto;border:0"></td></tr>
{rows}
      <tr><td align="center" style="padding:18px 20px 22px;background:#0f0e11;{SERIF};font-size:15px;color:#9a96a0">
        <a href="https://www.noctibat.com/" style="color:#9a96a0;text-decoration:none">&#10022; {foot} &#10022;</a>
        <p style="margin:10px 0 0;{F};font-size:13px;line-height:1.6;color:#9a96a0">{hilfe}</p>
        <p style="margin:8px 0 0;{F};font-size:12px;line-height:1.6"><a href="https://www.noctibat.com/impressum.html" style="color:#9a96a0;text-decoration:underline">Impressum</a> &nbsp;·&nbsp; <a href="https://www.noctibat.com/datenschutz.html" style="color:#9a96a0;text-decoration:underline">Datenschutz</a></p>
      </td></tr>
    </table>
  </td></tr>
</table>
'''
D = os.path.dirname(os.path.abspath(__file__))
NAME = {'verify': 'E-Mail-Adresse bestätigen (Email address verification)', 'passwort': 'Passwort zurücksetzen (Password reset)', 'wechsel': 'Neue E-Mail-Adresse bestätigen (nur eigener Versand)', 'code': 'Code zum Bestätigen (nur eigener Versand)', 'loeschen': 'Code zum Löschen des Kontos (nur eigener Versand)', 'hinweis': 'Hinweis an die alte Adresse (nur eigener Versand)', 'geaendert': 'Änderung der E-Mail-Adresse (Email address change)', 'zweifaktor': 'Multi-Faktor-Registrierung (Multi-factor enrollment)'}
for kind in T:
    if 'btn' not in T[kind]['de']: continue # nur eigener Versand, nichts für die Firebase-Konsole
    for suf, langs in [('', ['de']), ('-en', ['en']), ('-2sprachig', ['de', 'en'])]:
        open(os.path.join(D, f'email-{kind}{suf}.html'), 'w').write(mail(kind, langs, f'Noctibat: E-Mail „{NAME[kind]}“, {"+".join(langs)}. Einspielen: Firebase-Konsole → Authentication → Vorlagen → {NAME[kind]} → Stift.'))
# Fassungen für den eigenen Versand (functions/mails.js): je Sprache eine E-Mail, dazu reiner Text
import json, re
def text(t): c = lambda x: re.sub(r'<[^>]+>', '', x); return '\n\n'.join([c(t['hi']), c(t['p1']), *([t['btn'] + ':\n%LINK%'] if 'btn' in t else ['%CODE%'] if '%CODE%' in t['subj'] else []), c(t['info']), *([c(t['alt'])] if 'btn' not in t and t['alt'] else []), c(t['no']), c(t['foot']) + '\nhttps://www.noctibat.com/'])
json.dump({k: {l: {'subj': T[k][l]['subj'], 'html': mail(k, [l], NAME[k]).split('-->', 1)[1].strip(), 'text': text(T[k][l])} for l in ('de', 'en')} for k in ('verify', 'passwort', 'wechsel', 'code', 'loeschen', 'hinweis')},
  open(os.path.join(D, '..', 'functions', 'mail-vorlagen.json'), 'w'), ensure_ascii=False, indent=1)
print('ok')
