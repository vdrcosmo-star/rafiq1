'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const get=(key,fallback)=>Rafiq.store.get('access:'+key,fallback);
  const save=(key,value)=>Rafiq.store.set('access:'+key,value);
  const sayStatus = (id,msg) => {$(id).textContent=msg;};
  let ownedSpeech=null, recog=null, mode=null;
  function readSpeech(text,status='a-read-status',rate=1,lang=Rafiq.SPEECH[Rafiq.lang]){if(!text.trim()){sayStatus(status,'اكتب نصًا أولًا.');return;}ownedSpeech=true;const ok=Rafiq.speak(text,{rate,lang,onend:()=>{ownedSpeech=null;sayStatus(status,'انتهت القراءة.');},onerror:()=>{ownedSpeech=null;sayStatus(status,'تعذّر تشغيل القراءة؛ تحقق من أصوات الجهاز.');}});sayStatus(status,ok?'جارٍ النطق…':'النطق غير مدعوم على هذا المتصفح.');}
  function stopSpeech(){if(ownedSpeech){ownedSpeech=null;speechSynthesis.cancel();}sayStatus('a-read-status','توقفت القراءة.');}
  const read=()=>readSpeech($('a-text').value,'a-read-status',Number($('a-rate').value));
  const clock=()=>readSpeech(new Intl.DateTimeFormat(Rafiq.LOCALES[Rafiq.lang],{dateStyle:'full',timeStyle:'short'}).format(new Date()));
  const next=()=>readSpeech(window.RafiqAccess?.nextDose() || 'افتح قسم مواعيد الدواء لإضافة مواعيدك.');
  $('a-read').onclick=read; $('a-stop').onclick=stopSpeech; $('a-clock').onclick=clock; $('a-next').onclick=next;
  $('a-file').onchange=async()=>{const f=$('a-file').files[0];if(!f)return;if(f.size>1000000){sayStatus('a-read-status','الحد الأقصى للملف 1 ميغابايت.');return;}try{$('a-text').value=await f.text();sayStatus('a-read-status','تم فتح الملف النصي.');}catch{sayStatus('a-read-status','تعذّر فتح الملف.');}};
  $('a-reply-speak').onclick=()=>readSpeech($('a-reply').value,'a-reply-status');
  $('a-copy').onclick=async()=>{try{await navigator.clipboard.writeText([$('a-caption').value,$('a-reply').value].filter(Boolean).join('\n'));sayStatus('a-reply-status','تم نسخ النص.');}catch{sayStatus('a-reply-status','تعذّر النسخ تلقائيًا؛ حدّد النص وانسخه يدويًا.');}};
  $('a-clear').onclick=()=>{$('a-caption').value='';$('a-reply').value='';$('a-interim').textContent='';sayStatus('a-reply-status','تم مسح النص.');};
  function normalize(s){return s.replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/[\u064B-\u065F]/g,'').replace(/[.،؟!]/g,'').trim();}
  function command(text){const t=normalize(text);if(['طوارئ','افتح الطوارئ','الطوارئ'].includes(t)){window.RafiqEmergency();return 'تم فتح شاشة الطوارئ.';} const cmds=[['الرئيسيه','home'],['الصفحه الرئيسيه','home'],['الوصول','access'],['مساعد الوصول','access'],['الاشاره','sign'],['مترجم الاشاره','sign'],['الدواء','meds'],['مواعيد الدواء','meds']];const found=cmds.find(([phrase])=>phrase===t || 'افتح '+phrase===t);if(found){location.hash='#/'+found[1];return 'تم فتح القسم المطلوب.';} if(['الوقت','اقرا الوقت','الساعه'].includes(t)){clock();return 'قراءة الوقت.';} if(['الجرعه القادمه','اقرا الجرعه القادمه'].includes(t)){next();return 'قراءة الجرعة القادمة.';} if(t==='اقرا النص'){read();return 'قراءة النص.';} if(['توقف','ايقاف'].includes(t)){stopSpeech();return 'إيقاف القراءة.';}return 'الأمر غير معروف. جرّب أحد الأوامر المكتوبة.';}
  function buttons(active){$('a-listen').disabled=active;$('a-command').disabled=active;$('a-listen-stop').disabled=!(active&&mode==='caption');$('a-command-stop').disabled=!(active&&mode==='command');}
  function start(kind){
    if(recog)return;if(kind==='command'&&Rafiq.lang!=='ar'){sayStatus('a-command-status','Arabic voice commands are available in Arabic mode only.');return;}
    const R=window.SpeechRecognition||window.webkitSpeechRecognition;
    const status=kind==='caption'?'a-listen-status':'a-command-status';
    if(!R){sayStatus(status,'التعرف الصوتي غير مدعوم هنا. يمكنك استخدام الكتابة أو تجربة Chrome على جهاز يدعمه.');return;}
    let r;try{r=new R();r.lang=kind==='caption'?$('a-lang').value:Rafiq.SPEECH[Rafiq.lang];r.continuous=kind==='caption';r.interimResults=kind==='caption';}catch{sayStatus(status,'تعذّر تهيئة الميكروفون.');return;}
    recog=r;mode=kind;buttons(true);let failed=false;
    r.onstart=()=>sayStatus(status,'الميكروفون يعمل الآن.');
    r.onresult=e=>{if(recog!==r)return;let interim='';for(let i=e.resultIndex;i<e.results.length;i++){let part=e.results[i][0].transcript;if(e.results[i].isFinal){if(kind==='caption'){$('a-caption').value+=($('a-caption').value?' ':'')+part.trim();}else{sayStatus(status,'سمعت: '+part+' — '+command(part));}}else interim+=part;}if(kind==='caption')$('a-interim').textContent=interim;};
    r.onerror=e=>{failed=true;sayStatus(status,({ 'not-allowed':'لم يُمنح إذن الميكروفون.','audio-capture':'لا يتوفر ميكروفون.','no-speech':'لم يُلتقط كلام. حاول مرة أخرى.','network':'تعذر الاتصال بخدمة التعرف.'}[e.error]||'توقف التعرف على الكلام.'));};
    r.onend=()=>{if(recog===r){recog=null;mode=null;buttons(false);$('a-interim').textContent='';if(!failed&&kind==='caption')sayStatus(status,'توقف الاستماع. يمكنك بدء جلسة أخرى.');}};
    try{r.start();sayStatus(status,'جارٍ طلب إذن الميكروفون…');}catch{recog=null;mode=null;buttons(false);sayStatus(status,'تعذّر تشغيل الميكروفون.');}
  }
  function stopRec(abort=false){if(recog){try{abort?recog.abort():recog.stop();}catch{}}}
  document.addEventListener('rafiq-language',()=>{stopRec(true);const l=Rafiq.SPEECH[Rafiq.lang],sel=$('a-lang');if(![...sel.options].some(o=>o.value===l))sel.add(new Option(l,l));sel.value=l;});
  $('a-listen').onclick=()=>start('caption');$('a-command').onclick=()=>start('command');$('a-listen-stop').onclick=()=>stopRec();$('a-command-stop').onclick=()=>stopRec();
  window.addEventListener('hashchange',()=>{if(location.hash!=='#/access')stopRec(true);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopRec(true);});
  const saved=get('card',null);if(saved && typeof saved.message==='string'){$('a-message').value=saved.message;$('a-contact').value=typeof saved.phone==='string'?saved.phone:'';}
  $('a-save-card').onclick=()=>sayStatus('a-card-status',save('card',{message:$('a-message').value,phone:$('a-contact').value})?'تم الحفظ على هذا الجهاز.':'تعذّر الحفظ المحلي.');
  $('a-delete-card').onclick=()=>{try{localStorage.removeItem('sanad:access:card');}catch{}$('a-message').value='من فضلك، أحتاج إلى مساعدتك. تواصل معي بطريقة واضحة ومناسبة.';$('a-contact').value='';sayStatus('a-card-status','تم مسح البيانات من البطاقة.');};
  const dlg=$('a-card-dialog');
  window.RafiqEmergency=(sentence='')=>{const raw=$('a-message').value.trim();const message=raw=== 'من فضلك، أحتاج إلى مساعدتك. تواصل معي بطريقة واضحة ومناسبة.'||!raw?Rafiq.T(raw||'من فضلك، أحتاج إلى مساعدتك.'):raw;const phone=$('a-contact').value.trim();$('a-card-message').textContent=sentence||message;$('emergency-saved').textContent=message;$('a-card-phone').textContent=phone?'☎ '+phone:'';const valid=/^\+?[\d\s()-]{5,25}$/.test(phone);$('a-call').hidden=!valid;if(valid)$('a-call').href='tel:'+phone.replace(/[^\d+]/g,'');else $('a-call').removeAttribute('href');const chips=$('emergency-chips');chips.replaceChildren();const phrases=[message,...(sentence?[sentence]:[]),'أنا أصم ولا أسمع','أحتاج إسعافاً','أحتاج مساعدة','اتصل بالشرطة','أنا في خطر','أنا تائه','اكتب لي من فضلك',...(window.RafiqSignData||[]).filter(s=>['health','emergency'].includes(s.cat)).map(s=>Rafiq.T(s.word))];for(const t of new Set(phrases)){const b=document.createElement('button');b.className='btn';b.type='button';b.textContent=Rafiq.T(t);b.onclick=()=>{$('a-card-message').textContent=Rafiq.T(t);};chips.append(b);}if(!dlg.open)dlg.showModal();};
  for(const id of ['a-show-card','home-emergency','sign-emergency'])$(id).onclick=()=>window.RafiqEmergency();
  $('a-card-close').onclick=()=>dlg.close();$('a-card-speak').onclick=()=>readSpeech($('a-card-message').textContent,'a-card-status');
  function visual(on){document.documentElement.dataset.visualAlert=on?'on':'off';$('a-visual').checked=on;}
  visual(get('visual',true)!==false);$('a-visual').onchange=()=>{visual($('a-visual').checked);save('visual',$('a-visual').checked);};
  $('a-visual-test').onclick=()=>{if($('a-test-banner')){$('a-test-banner').remove();return;}const b=document.createElement('div');b.id='a-test-banner';b.className='a-test-alert';b.setAttribute('role','alert');b.textContent='تجربة: حان موعد الدواء — هذا تنبيه تجريبي فقط.';const close=document.createElement('button');close.className='btn';close.textContent='إغلاق التنبيه';close.onclick=()=>{b.remove();$('a-visual-test').focus();};b.appendChild(close);$('a-visual-status').before(b);close.focus();};
  $('a-vibrate-test').onclick=()=>{let ok=false;try{ok=typeof navigator.vibrate==='function'&&navigator.vibrate([300,150,300]);}catch{}sayStatus('a-visual-status',ok?'أُرسل طلب الاهتزاز إلى الجهاز.':'الاهتزاز غير مدعوم أو غير متاح.');};
  document.querySelectorAll('[data-access-jump]').forEach(el=>el.addEventListener('click',()=>{setTimeout(()=>{const h=$('access-'+el.dataset.accessJump)?.querySelector('h2');h?.focus();h?.scrollIntoView({block:'start'});},150);}));
})();
