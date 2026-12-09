from playwright.sync_api import sync_playwright
from pathlib import Path
import re,json
root=Path(__file__).resolve().parents[1]; h=(root/'index.html').read_text();h=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text().replace('</script','<\\/script')+'</script>',h);h=re.sub(r'<link[^>]+(?:stylesheet|preconnect|manifest)[^>]*>', '',h);h=re.sub(r'<img[^>]+src="[^">]+"','<img',h);h=h.replace('<head>','<head><script>const mem={};Object.defineProperty(window,"localStorage",{value:{getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=String(v)},removeItem:k=>delete mem[k]}});</script>');
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page();errors=[];page.on('pageerror',lambda e: (errors.append(str(e)),print('PAGEERROR',e)));page.set_content(h,wait_until='domcontentloaded');page.wait_for_timeout(400);print('RafiqAccess',page.evaluate('typeof RafiqAccess'));print('route',page.locator('.view:visible').count());print('langs',page.locator('#lang-select option').count());
 for r in ['sign','access','meds','waste','home']:
  page.evaluate('(r)=>location.hash="#/"+r',r);page.wait_for_timeout(100);print(r,page.locator('.view:visible').get_attribute('data-route'))
 print('errors',errors);b.close()
