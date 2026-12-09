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
 for width in [320,390,768,1024,1366,1540]:
  pg.set_viewport_size({'width':width,'height':844})
  for lang in ['ar','en']:
   pg.evaluate('(l)=>Rafiq.setLang(l)',lang)
   for scale in [1,1.6,2]:
    pg.evaluate('(s)=>document.documentElement.style.setProperty("--fs",s)',scale)
    pg.wait_for_timeout(30)
    res=pg.evaluate("""()=>{const h=document.querySelector('.site-header');const nodes=[...h.querySelectorAll('.brand,.header-controls>*,.nav-desktop a')].filter(e=>e.getClientRects().length);const r=nodes.map(e=>e.getBoundingClientRect());return {bounds:r.every(b=>b.left>=-1&&b.right<=innerWidth+1),separate:r.every((a,i)=>r.every((b,j)=>i===j||Math.min(a.right,b.right)-Math.max(a.left,b.left)<1||Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)<1)),fit:nodes.every(e=>e.scrollWidth<=e.clientWidth+2),text:h.innerText}}""")
    check(f'{width}/{lang}/{scale}: {res["bounds"]}/{res["separate"]}/{res["fit"]}',res['bounds'] and res['separate'] and res['fit']);
    if width==1540 and scale==1.6:pg.locator('.site-header').screenshot(path='/tmp/header-'+lang+'.png');print(res['text'])
 pg.evaluate("document.documentElement.style.setProperty('--fs',1)");pg.set_viewport_size({'width':1366,'height':844});pg.evaluate("Rafiq.setLang('en')");pg.locator('#theme-toggle').click();check('English preference retained',pg.evaluate("Rafiq.store.get('prefs',{}).lang==='en'"));pg.locator('#theme-toggle').click();check('no runtime errors',not err); print(err);b.close()
(root/'HEADER-TEST-RESULTS.json').write_text(json.dumps(results,indent=2))
