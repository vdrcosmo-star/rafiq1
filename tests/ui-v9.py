from pathlib import Path
from playwright.sync_api import sync_playwright
import re,json,base64
root=Path(__file__).resolve().parents[1]; h=(root/'index.html').read_text()
h=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text().replace('</script','<\\/script')+('\n'+(root/'lang/en.js').read_text() if m[1]=='lang/ar.js' else '')+'</script>',h)
h=re.sub(r'<link[^>]*>', '',h);h=h.replace('</head>','<style>'+ (root/'style.css').read_text()+'\n'+(root/'v9.css').read_text()+'</style></head>');h=re.sub(r'src="(brand-symbol.png|rafiq-logo.png)"',lambda m:'src="data:image/png;base64,'+base64.b64encode((root/m[1]).read_bytes()).decode()+'"',h)
h=h.replace('<head>','<head><script>const mem={};Object.defineProperty(window,"localStorage",{value:{getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=String(v)},removeItem:k=>delete mem[k],key:i=>Object.keys(mem)[i],get length(){return Object.keys(mem).length}}});</script>')
results=[]
def check(k,v):results.append({'test':k,'pass':bool(v)});print(('PASS' if v else 'FAIL'),k,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);pg=b.new_page(viewport={'width':390,'height':844});err=[];pg.on('pageerror',lambda e:err.append(str(e)));pg.set_content(h,wait_until='domcontentloaded');pg.wait_for_timeout(250)
 def go(r):pg.evaluate('(r)=>location.hash="#/"+r',r);pg.wait_for_timeout(140)
 for width in [320,390,768,1366]:
  pg.set_viewport_size({'width':width,'height':844});
  for lang in ['ar','en']:
   pg.evaluate('(l)=>Rafiq.setLang(l)',lang);pg.wait_for_timeout(80)
   for route in ['home','sign','access','meds','waste']:
    go(route);check(f'no horizontal overflow {width}/{lang}/{route}',pg.evaluate('document.documentElement.scrollWidth <= innerWidth+1'))
 pg.set_viewport_size({'width':390,'height':844});pg.evaluate("Rafiq.setLang('ar')");go('home');pg.screenshot(path='/tmp/rafiq-v9-home.png',full_page=True,animations='disabled')
 pg.locator('#v9-mode-open').click();pg.locator('[data-v9-mode=simple]').click();check('simple mode',pg.locator('html').get_attribute('data-ui-mode')=='simple');pg.locator('[data-fav=read]').click();check('favorite first',pg.locator('#v9-tools article').first.get_attribute('data-tool')=='read');
 pg.locator('[data-tool=chat] a').click();pg.wait_for_timeout(220);check('home opens conversation panel',pg.locator('#access-deaf').is_visible() and not pg.locator('#access-blind').is_visible());pg.locator('[data-v9-access=blind]').click();check('access tabs',pg.locator('#access-blind').is_visible());
 go('meds');pg.screenshot(path='/tmp/rafiq-v9-meds.png',full_page=True,animations='disabled');pg.locator('#med-add-jump').click();check('wizard first step',pg.locator('#m-name').is_visible() and not pg.locator('#m-repeat').is_visible());pg.locator('#m-name').fill('UI test');pg.locator('#v9-form-next').click();check('wizard schedule',pg.locator('#m-repeat').is_visible());pg.locator('#m-add-time').click();pg.locator('#v9-form-next').click();check('wizard review',pg.locator('#v9-review').is_visible() and 'UI test' in pg.locator('#v9-review').inner_text());pg.locator('#m-submit').click();check('wizard saved and listed',pg.locator('#med-list').is_visible() and 'UI test' in pg.locator('#med-list').inner_text());pg.locator('#med-list [data-edit]').first.click();check('edit reveals form',pg.locator('#m-name').is_visible() and pg.locator('#m-name').input_value()=='UI test');
 pg.locator('#v9-form-exit').click();pg.once('dialog',lambda d:d.accept());pg.locator('#med-list [data-del]').first.click();check('delete with undo available',pg.locator('#v9-undo-box').is_visible() and 'UI test' not in pg.locator('#med-list').inner_text());pg.locator('#v9-undo-med').click();check('undo restores medication', 'UI test' in pg.locator('#med-list').inner_text());pg.locator('[data-v9-med=log]').click();check('history tab',pg.locator('#bars').is_visible());pg.locator('[data-v9-med=alarm]').click();check('alarm tab',pg.locator('#alarm-heading').is_visible());pg.locator('#v9-emergency').click();check('global emergency',pg.locator('#a-card-dialog').evaluate('(e)=>e.open'));pg.locator('#a-card-close').click();
 pg.evaluate("Rafiq.setLang('en')");pg.wait_for_timeout(100);go('home');pg.screenshot(path='/tmp/rafiq-v9-en.png',full_page=True,animations='disabled');check('English direction',pg.locator('html').get_attribute('dir')=='ltr');check('two language choices',pg.locator('#lang-select option').count()==2);check('no runtime errors',not err);print('errors',err);b.close()
(root/'UI-TEST-RESULTS.json').write_text(json.dumps(results,indent=2))
