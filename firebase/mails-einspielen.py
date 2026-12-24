# Spielt die vier E-Mail-Vorlagen (firebase/email-*-2sprachig.html) ins echte Firebase-Projekt ein.
# python3 firebase/mails-einspielen.py       zeigt nur, was sich ändern würde
# python3 firebase/mails-einspielen.py JA    ändert es wirklich (vorher Inayas Zustimmung holen)
# Das SMTP-Passwort wird weder gelesen noch geändert.
import json, os, re, subprocess, sys, urllib.request
P = 'nachtfalter-fe3d1'; U = f'https://identitytoolkit.googleapis.com/admin/v2/projects/{P}/config'
D = os.path.dirname(os.path.abspath(__file__))
ART = {'verifyEmailTemplate': 'verify', 'resetPasswordTemplate': 'passwort', 'changeEmailTemplate': 'geaendert', 'revertSecondFactorAdditionTemplate': 'zweifaktor'}
def call(method='GET', url=U, body=None):
    tok = subprocess.run(['gcloud', 'auth', 'print-access-token'], capture_output=True, text=True, check=True).stdout.strip()
    r = urllib.request.Request(url, method=method, data=json.dumps(body).encode() if body else None, headers={'Authorization': 'Bearer ' + tok, 'x-goog-user-project': P, 'Content-Type': 'application/json'})
    try: return json.load(urllib.request.urlopen(r))
    except urllib.error.HTTPError as e: sys.exit(f'Abgelehnt ({e.code}): ' + e.read().decode()[:600])
send, mask = {'callbackUri': 'https://www.noctibat.com/', 'smtp': {'senderEmail': 'noreply@noctibat.com', 'host': 'mxe86c.netcup.net'}}, ['notification.sendEmail.callbackUri', 'notification.sendEmail.smtp.senderEmail', 'notification.sendEmail.smtp.host']
for k, art in ART.items():
    s = open(os.path.join(D, f'email-{art}-2sprachig.html'), encoding='utf8').read()
    subj = re.search(r'Betreff: (.*?) · Absendername', s)[1]
    send[k] = {'senderLocalPart': 'noreply', 'senderDisplayName': 'Noctibat', 'replyTo': 'info@noctibat.com', 'subject': subj, 'body': s[s.index('-->') + 3:].strip(), 'bodyFormat': 'HTML'}
    mask.append('notification.sendEmail.' + k)
alt = call()['notification']['sendEmail']
print('Links:', alt.get('callbackUri'), '→', send['callbackUri']); print('Absender:', alt.get('smtp', {}).get('senderEmail'), '→ noreply@noctibat.com'); print('Server:', alt.get('smtp', {}).get('host'), '→ mxe86c.netcup.net | Versand:', alt.get('method'))
for k in ART: print(k, '|', alt.get(k, {}).get('subject'), '→', send[k]['subject'], f"({len(send[k]['body'])} Zeichen)")
if sys.argv[1:] == ['JA']:
    n = call('PATCH', U + '?updateMask=' + ','.join(mask), {'notification': {'sendEmail': send}})['notification']['sendEmail']
    print('Eingespielt:', all(n.get(k, {}).get('body', '').strip() == send[k]['body'] for k in ART))
