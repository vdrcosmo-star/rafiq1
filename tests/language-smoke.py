from pathlib import Path
from playwright.sync_api import sync_playwright
import re,json
root=Path(__file__).resolve().parents[1]; h=(root/'index.html').read_text();h=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text()+ ('\n'+'\n'.join((root/'lang'/f'{c}.js').read_text() for c in ['en','fr','de','es','tr']) if m[1]=='lang/ar.js' else '')+'</script>',h);h=re.sub(r'<link[^>]+(?:stylesheet|preconnect|manifest)[^>]*>', '',h);h=h.replace('<head>','<head><script>const mem={};Object.defineProperty(window,"localStorage",{value:{getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=String(v)},removeItem:k=>delete mem[k]}});</script>');
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);pg=b.new_page();pg.set_content(h,wait_until='domcontentloaded');pg.evaluate("Rafiq.setLang('en')");pg.wait_for_timeout(100)
 for r in ['home','access','sign','meds','waste']:
  pg.evaluate('(r)=>location.hash="#/"+r',r);pg.wait_for_timeout(100);print('\nROUTE',r);print('\n'.join(pg.evaluate('''()=>{const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;const a=[];while(n=w.nextNode()){const e=n.parentElement,t=n.textContent.trim();if(t&&/[\\u0600-\\u06ff]/.test(t)&&e&& !e.closest('[hidden],script,style,dialog:not([open]),[data-i18n-skip]')&&e.getClientRects().length)a.push(t);}return [...new Set(a)];}''')))
 b.close()
