from playwright.sync_api import sync_playwright
from pathlib import Path
import re,json,base64,datetime
root=Path(__file__).resolve().parents[1]; html=(root/'index.html').read_text();
def inlined(seed):
 h=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text().replace('</script','<\\/script')+ ('\n'+'\n'.join((root/'lang'/f'{c}.js').read_text() for c in ['en','fr','de','es','tr']) if m[1]=='lang/ar.js' else '')+'</script>',html);h=re.sub(r'<link[^>]+(?:stylesheet|preconnect|manifest)[^>]*>', '',h);h=re.sub(r'<img[^>]+src="[^">]+"','<img',h);h=h.replace('<head>','<head><script>const mem='+json.dumps({k:json.dumps(v,ensure_ascii=False) for k,v in seed.items()},ensure_ascii=False)+';Object.defineProperty(window,"localStorage",{value:{getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=String(v)},removeItem:k=>delete mem[k]}});window.confirm=()=>true;window.print=()=>{};window.captured=[];const nativeURL=URL.createObjectURL.bind(URL);URL.createObjectURL=b=>{if(b.type.includes("calendar")||b.type.includes("json")){b.text().then(t=>captured.push(t));}return nativeURL(b)};HTMLAnchorElement.prototype.click=function(){};</script>');return h
res=[]
def check(name,cond,details=''):
 res.append({'name':name,'pass':bool(cond),'details':details});print(('PASS' if cond else 'FAIL'),name,details,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page();errors=[];page.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',e,flush=True)));today,tm,dow=page.evaluate('()=>{const d=new Date();return [d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"),String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0"),d.getDay()]}'); day=datetime.date.fromisoformat(today); past=str(day-datetime.timedelta(days=3)); tomorrow=str(day+datetime.timedelta(days=1));
 img='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j/2sAAAAASUVORK5CYII='
 base={'id':'same','name':'Test A','dose':'1','kind':'💊','times':[tm],'food':'water','stock':1,'repeat':'weekdays','days':[dow],'every':2,'start':past,'end':tomorrow,'image':img}
 seed={'sanad:prefs':{'sound':False,'voice':False,'vibrate':False},'sanad:profiles':[{'id':'main','name':'Alpha'},{'id':'other','name':'Beta'}],'sanad:meds':[base,dict(base,id='wrongday',name='Not today',days=[(dow+1)%7]),dict(base,id='expired',name='Expired',start=past,end=str(day-datetime.timedelta(days=1)),repeat='daily')],'sanad:meds:other':[dict(base,name='Test B',repeat='interval',every=3,days=[])],'sanad:log':{},'sanad:log:other':{},'sanad:access:card':{'message':'HELP','phone':'+201234567890'}}
 page.set_content(inlined(seed),wait_until='domcontentloaded');page.wait_for_timeout(1300)
 def route(r):page.evaluate('(r)=>location.hash="#/"+r',r);page.wait_for_timeout(120)
 route('meds');check('weekday filtering',page.locator('#doses .dose').count()==1 and 'Test A' in page.locator('#doses').inner_text())
 check('two alerts same ID/time',page.locator('.g-alert').count()==2, page.locator('.g-alert').all_text_contents().__str__()[:200]); check('alert profile names',all(x in page.locator('#global-alerts').inner_text() for x in ['Alpha','Beta']))
 check('image in list and alert',page.locator('#med-list img').count()>=1 and page.locator('.g-alert img').count()==2)
 check('stock warning visible',page.locator('#stock-warn').is_visible())
 page.locator('.g-alert').filter(has_text='Alpha').locator('[data-a="take"]').evaluate('(e)=>e.click()');page.wait_for_timeout(200);check('take removes only one alert',page.locator('.g-alert').count()==1 and 'Beta' in page.locator('.g-alert').inner_text());check('stock decrement',page.evaluate('JSON.parse(mem["sanad:meds"])[0].stock')==0)
 page.locator('.g-alert').locator('[data-a="snooze"]').evaluate('(e)=>e.click()');page.wait_for_timeout(200);check('snooze',page.locator('.g-alert').count()==0 and page.evaluate('Object.values(JSON.parse(mem["sanad:alerts-v2"])).some(a=>a.snoozed)'))
 page.select_option('#profile-select','other');check('interval filtering',page.locator('#doses .dose').count()==1 and 'Test B' in page.locator('#doses').inner_text())
 page.locator('#n-calendar').evaluate('(e)=>e.click()');page.wait_for_timeout(150);cal=page.evaluate('captured.at(-1)||""');check('interval ICS',all(x in cal for x in ['INTERVAL=3','UNTIL=','Beta','DTSTART:'+past.replace('-','')]))
 page.select_option('#profile-select','main');page.locator('#n-calendar').evaluate('(e)=>e.click()');page.wait_for_timeout(150);cal=page.evaluate('captured.at(-1)||""');check('weekday ICS','BYDAY=' in cal and 'Alpha' in cal)
 page.locator('#med-print').evaluate('(e)=>e.click()');check('print thumbnail',page.locator('#print-sheet .print-thumb').count()==3)
 page.locator('#med-export').evaluate('(e)=>e.click()');page.wait_for_timeout(150);data=page.evaluate('captured.at(-1)');check('JSON export',json.loads(data)['meds'][0]['image']==img);page.locator('#med-import').set_input_files({'name':'restore.json','mimeType':'application/json','buffer':data.encode()});page.wait_for_timeout(250);check('JSON restore',page.evaluate('JSON.parse(mem["sanad:meds"])[0].stock')==0)
 page.locator('#med-import').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'{"meds":[{"name":"bad","times":["99:99"]}]}'});page.wait_for_timeout(250);check('bad JSON rejected',page.evaluate('JSON.parse(mem["sanad:meds"])[0].name')=='Test A')
 page.locator('[data-edit="same"]').evaluate('(e)=>e.click()');page.locator('#m-photo-remove').evaluate('(e)=>e.click()');page.locator('#med-form').evaluate('(e)=>e.dispatchEvent(new Event("submit",{cancelable:true}))');page.wait_for_timeout(150);check('remove photo on save',page.evaluate('JSON.parse(mem["sanad:meds"])[0].image')=='')
 for r,id in [('home','home-emergency'),('sign','sign-emergency'),('access','a-show-card')]:
  route(r);page.locator('#'+id).evaluate('(e)=>e.click()');check('emergency '+r,page.locator('#a-card-dialog').evaluate('(e)=>e.open') and page.locator('#a-call').get_attribute('href')=='tel:+201234567890');page.locator('#a-card-close').evaluate('(e)=>e.click()')
 route('sign');page.locator('[data-sign-mode="translate"]').evaluate('(e)=>e.click()');page.locator('#sign-input').fill('سلام');page.locator('#sign-build').evaluate('(e)=>e.click()');check('fingerspelling',page.locator('#sign-sequence button').count()==4)
 page.locator('[data-sign-mode="camera"]').evaluate('(e)=>e.click()');page.locator('#c-word').fill('Personal');page.locator('#c-phrase').evaluate('(e)=>e.click()');check('personal phrase',page.locator('#c-list').inner_text().find('Personal')>=0);page.locator('#l-toggle').evaluate('(e)=>e.click()');check('learn mode',not page.locator('#l-body').evaluate('(e)=>e.hidden'))
 route('home');for_lang=[]
 for lang in ['en','ar']:
  page.evaluate('(l)=>Rafiq.setLang(l)',lang);page.wait_for_timeout(100);for_lang.append((lang,page.locator('html').get_attribute('lang'),page.locator('html').get_attribute('dir')))
 check('two language switching',all(c==l and d==('rtl' if l=='ar' else 'ltr') for l,c,d in for_lang),str(for_lang))
 check('no runtime errors',not errors,str(errors));b.close()
(root/'TEST-RESULTS.json').write_text(json.dumps(res,ensure_ascii=False,indent=2))
