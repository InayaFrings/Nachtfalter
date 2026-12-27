import json,subprocess,urllib.request
P='nachtfalter-fe3d1'; T=subprocess.check_output(['gcloud','auth','print-access-token'],text=True).strip()
src=open('firebase/firestore.rules').read(); D='/databases/(default)/documents/'
au=lambda u:{'uid':u,'token':{'email_verified':True,'email':u+'@x.de'}}
def c(soll,art,pfad,uid,neu=None,alt=None,da=()):
    r={'expectation':soll,'request':{'auth':au(uid),'path':D+pfad,'method':art,'time':'2026-12-27T10:00:00Z'},'functionMocks':[]}
    if neu is not None: r['request']['resource']={'data':neu}
    if alt is not None: r['resource']={'data':alt}
    # genaue Pfade: gemockt, was vorhanden ist; alles andere nicht da
    ex={'sperren/Anna_Leo':'Anna_Leo' in da,'sperren/Leo_Leo':False,'sperren/Leo_Anna':'Leo_Anna' in da,'sperren/Anna_Anna':False,'auszeit/'+uid:False,'banned/'+uid:False}
    for k,v in ex.items(): r['functionMocks'].append({'function':'exists','args':[{'exactValue':D+k}],'result':{'value':v}})
    g={'chats/dm_Anna_Leo':{'members':['Anna','Leo']},'chats/g1':{'members':['Anna','Leo'],'pub':True},'friends/Anna':{'list':['Leo']},'friends/Leo':{'list':['Anna']}}
    for k,v in g.items(): r['functionMocks'].append({'function':'get','args':[{'exactValue':D+k}],'result':{'value':{'data':v}}})
    return r
B=('Anna_Leo',); N=[]
def t(n,*a,**k): N.append((n,c(*a,**k)))
nach={'from':'Leo','text':'x','ts':1}; kom={'kind':'c','by':'Leo','text':'x','ts':1}; ring={'from':'Leo','cid':'dm_Anna_Leo','tid':'audio','kind':'audio','at':1}
for soll,da,w in (('ALLOW',(),'frei'),('DENY',B,'blockiert')):
    t(w+' Nachricht',soll,'create','chats/dm_Anna_Leo/m/a',"Leo",nach,da=da); t(w+' Kommentar',soll,'create','chats/pi_Anna_p1/m/a','Leo',kom,da=da); t(w+' Story',soll,'create','chats/sc_Anna_1/m/a','Leo',kom,da=da)
    t(w+' Gästebuch',soll,'create','chats/wall_Anna/m/a','Leo',nach,da=da); t(w+' Erwähnung',soll,'create','chats/ment_Anna/m/a','Leo',{'by':'Leo','ts':1},da=da)
    t(w+' Anruf',soll,'create','rings/Anna/r/a','Leo',ring,da=da); t(w+' Chat ändern',soll,'update','chats/dm_Anna_Leo','Leo',{'members':['Anna','Leo'],'last':2},{'members':['Anna','Leo'],'last':1},da=da); t(w+' Chat anlegen',soll,'create','chats/dm_Anna_Leo','Leo',{'members':['Anna','Leo']},da=da)
    t(w+' alte ändern',soll,'update','chats/dm_Anna_Leo/m/a','Leo',{**nach,'text':'y'},nach,da=da)
    t(w+' Verlauf x','ALLOW','update','chats/dm_Anna_Leo/m/a','Leo',{**nach,'x':{'a':1}},nach,da=da); t(w+' Gruppe','ALLOW','create','chats/g1/m/a','Leo',nach,da=da)
    t(w+' lesen','ALLOW','get','chats/dm_Anna_Leo/m/a','Leo',None,nach,da=da); t(w+' eigenes löschen','ALLOW','delete','chats/dm_Anna_Leo/m/a','Leo',None,nach,da=da); t(w+' eigener Beitrag','ALLOW','create','chats/pi_Leo_p/m/a','Leo',kom,da=da); t(w+' Bild ablegen','ALLOW','create','chats/pimg_Leo/m/a','Leo',{'img':'x','by':'Leo','ts':1},da=da); t(w+' Tippen','ALLOW','create','chats/g1/t/Leo','Leo',{'ts':1},da=da)
for da in ((),B):
    t('Gruppenanruf','ALLOW','create','rings/Anna/r/a','Leo',{**ring,'cid':'g1'},da=da); t('Erwähnung Gruppe','ALLOW','create','chats/ment_Anna/m/a','Leo',{'by':'Leo','name':'Leo','c':'g1','text':'x','ts':1},da=da)
t('Erwähnung Gruppe mit Zusatzfeld','DENY','create','chats/ment_Anna/m/a','Leo',{'by':'Leo','name':'Leo','c':'g1','text':'x','ts':1,'k':'x'},da=B); t('Erwähnung privat','DENY','create','chats/ment_Anna/m/a','Leo',{'by':'Leo','name':'Leo','c':'dm_Anna_Leo','text':'x','ts':1},da=B)
sp={'by':'Anna','an':'Leo','ts':1}
t('Sperre anlegen','ALLOW','create','sperren/Anna_Leo','Anna',sp); t('Sperre fremd','DENY','create','sperren/Anna_Leo','Leo',sp); t('Sperre falsche ID','DENY','create','sperren/Anna_X','Anna',sp); t('Sperre Zusatzfeld','DENY','create','sperren/Anna_Leo','Anna',{**sp,'z':1}); t('Sperre gegen sich','DENY','create','sperren/Leo_Leo','Leo',{'by':'Leo','an':'Leo','ts':1})
t('Sperre löschen','ALLOW','delete','sperren/Anna_Leo','Anna',None,sp); t('Sperre fremd löschen','DENY','delete','sperren/Anna_Leo','Leo',None,sp); t('Sperre fremd lesen','DENY','get','sperren/Anna_Leo','Leo',None,sp); t('Sperre eigene lesen','ALLOW','get','sperren/Anna_Leo','Anna',None,sp); t('Liste fremd','DENY','list','sperren/Anna_Leo','Leo',None,sp)
def req(cs):
    q=urllib.request.Request(f'https://firebaserules.googleapis.com/v1/projects/{P}:test',json.dumps({'source':{'files':[{'name':'firestore.rules','content':src}]},'testSuite':{'testCases':cs}}).encode(),{'Authorization':'Bearer '+T,'x-goog-user-project':P,'Content-Type':'application/json'})
    try: return json.load(urllib.request.urlopen(q))
    except urllib.error.HTTPError as e: print(e.read()[:900]); raise SystemExit(1)
r=req([x for _,x in N]); print('Hinweise beim Übersetzen:',[i for i in r.get('issues',[])][:5]); f=0
for (n,_),e in zip(N,r['testResults']):
    if e['state']!='SUCCESS': f+=1; print('FALSCH',n,json.dumps(e)[:600])
print(len(N),'Fälle,',f,'falsch')
