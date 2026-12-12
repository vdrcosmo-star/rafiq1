from pathlib import Path
from playwright.sync_api import sync_playwright
import re,json,base64
root=Path(__file__).resolve().parents[1]; h=(root/'index.html').read_text()
h=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text().replace('</script','<\\/script')+('\n'+(root/'lang/en.js').read_text() if m[1]=='lang/ar.js' else '')+'</script>',h)
h=re.sub(r'<link[^>]*>', '',h);h=h.replace('</head>','<style>'+ (root/'style.css').read_text()+'\n'+(root/'v9.css').read_text()+'</style></head>');h=re.sub(r'src="(brand-symbol.png|rafiq-logo.png)"',lambda m:'src="data:image/png;base64,'+base64.b64encode((root/m[1]).read_bytes()).decode()+'"',h)
h=h.replace('<head>','<head><script>const mem={};Object.defineProperty(window,"localStorage",{value:{getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=String(v)},removeItem:k=>delete mem[k],key:i=>Object.keys(mem)[i],get length(){return Object.keys(mem).length}}});</script>')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);pg=b.new_page(viewport={'width':320,'height':800});err=[];pg.on('pageerror',lambda e:err.append(str(e)));pg.set_content(h,wait_until='domcontentloaded');pg.wait_for_timeout(250)
 for width in [320,390,1366]:
  pg.set_viewport_size({'width':width,'height':800})
  for lang,label in [('ar','تواصل معي'),('en','Contact me')]:
   pg.evaluate('(l)=>Rafiq.setLang(l)',lang);pg.wait_for_timeout(100)
   assert pg.locator('#contact-open').inner_text().strip()==label
   pg.locator('#contact-open').click();assert pg.locator('#contact-dialog').is_visible();assert pg.locator('#contact-title').inner_text()==label
   assert pg.locator('#contact-dialog a').count()==2
   assert pg.evaluate("document.querySelector('#contact-dialog').scrollWidth<=document.querySelector('#contact-dialog').clientWidth+2")
   pg.keyboard.press('Escape');assert not pg.locator('#contact-dialog').is_visible();assert pg.locator('#contact-open').evaluate('(e)=>document.activeElement===e')
   print('PASS contact dialog',width,lang)
 assert not err,err
 b.close()
