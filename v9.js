'use strict';
(() => {
 const $=id=>document.getElementById(id), $$=s=>[...document.querySelectorAll(s)], T=s=>Rafiq.T(s), root=document.documentElement;
 const contactDialog=$('contact-dialog'),contactOpen=$('contact-open');
 contactOpen.addEventListener('click',()=>{if(!contactDialog.open)contactDialog.showModal();});
 $('contact-close').addEventListener('click',()=>contactDialog.close());
 contactDialog.addEventListener('close',()=>contactOpen.focus());
 const select=(kind,key)=>{ $$(`[data-v9-${kind}]`).forEach(b=>{const active=b.dataset[kind==='med'?'v9Med':'v9Access']===key;b.setAttribute('aria-pressed',String(active));});if(kind==='med')$$('.v9-med-panel').forEach(p=>p.hidden=p.id!=='v9-med-'+key);else $$('.access-grid>.access-card').forEach(p=>p.hidden=p.id!=='access-'+key);};
 let step=0;
 function review(){const el=$('v9-review');el.replaceChildren();for(const [label,val] of [['الاسم',$('m-name').value],['الجرعة',$('m-dose').value],['المواعيد',$('m-times').textContent.trim()],['الشخص',$('profile-select').selectedOptions[0]?.textContent||'']]){const line=document.createElement('div'),b=document.createElement('strong');b.textContent=T(label);const v=document.createElement('span');v.textContent=val||'—';line.append(b,v);el.append(line);}}
 function setStep(n){step=Math.max(0,Math.min(2,n));$$('[data-v9-step]').forEach(e=>e.hidden=+e.dataset.v9Step!==step);$('v9-form-back').hidden=step===0;$('v9-form-next').hidden=step===2;$('m-submit').hidden=step!==2;$('v9-step-label').textContent=`${T('الخطوة')} ${step+1} ${T('من')} 3 · ${T(['معلومات الدواء','جدول الاستخدام','المراجعة والحفظ'][step])}`;$$('.v9-step-track i').forEach((e,i)=>e.classList.toggle('active',i<=step));if(step===2)review();}
 function showMed(k,focus=false){select('med',k);if(k==='form')setStep(0);if(focus){const h=$('v9-med-'+k).querySelector('h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true});}}}
 $$('[data-v9-med]').forEach(b=>b.onclick=()=>showMed(b.dataset.v9Med));$$('[data-v9-access]').forEach(b=>b.onclick=()=>access(b.dataset.v9Access));
 function access(k){select('access',k);if(k!=='deaf'&&!$('a-listen-stop').disabled)$('a-listen-stop').click();if(k!=='voice'&&!$('a-command-stop').disabled)$('a-command-stop').click();}
 document.addEventListener('click',e=>{const a=e.target.closest('[data-access-jump]');if(a)access(a.dataset.accessJump);const id=e.target.closest('button')?.id;if(id==='med-add-jump'||id==='v9-add-med')showMed('form');if(id==='med-today-jump')showMed('today');if(id==='med-alert-jump')showMed('alarm');},true);
 // Finder is an existing independent control; reveal target before its delayed focus.
 $('finder-results').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const t=b.querySelector('strong')?.textContent;for(const [key,name] of [['blind','القارئ الصوتي'],['deaf','المحادثة المباشرة'],['voice','الأوامر الصوتية'],['emergency','بطاقة المساعدة']])if(t===T(name))access(key);},true);
 document.addEventListener('v9-med-edit',()=>showMed('form'));document.addEventListener('v9-med-saved',()=>showMed('list',true));
 $('v9-form-back').onclick=()=>setStep(step-1);$('v9-form-next').onclick=()=>{if(step===0&&!$('m-name').value.trim()){$('m-err').textContent=T('من فضلك اكتب اسم الدواء.');$('m-name').focus();return;}if(step===1&&!$('m-times').querySelector('button')){$('m-err').textContent=T('أضف موعداً واحداً على الأقل.');$('m-add-time').focus();return;}$('m-err').textContent='';setStep(step+1);$('v9-step-label').scrollIntoView({block:'nearest'});};
 $('v9-form-exit').onclick=()=>showMed('list');$('m-cancel').addEventListener('click',()=>showMed('list'));
 $('med-form').addEventListener('submit',e=>{if(e.isTrusted&&step<2){e.preventDefault();e.stopImmediatePropagation();$('v9-form-next').click();}},true);
 // Existing form handles all validation. Reveal fields containing errors after submission.
 $('med-form').addEventListener('submit',()=>{const err=$('m-err').textContent;if(err){if(!$('m-name').value.trim())setStep(0);else if(/موعد|يوم|تاريخ|time|day|date/i.test(err))setStep(1);}});
 showMed('today');access('blind');
 $('v9-emergency').onclick=()=>window.RafiqEmergency();
 $('v9-learn').onclick=()=>{document.querySelector('[data-sign-mode="camera"]').click();$('learn').scrollIntoView({block:'start'});$('l-toggle').focus({preventScroll:true});};
 const hands=document.createElement('p');hands.className='v9-camera-info';hands.setAttribute('role','status');$('cam-status').after(hands);let count=0;function handText(){hands.textContent=T('اليد المكتشفة')+': '+count+' / 2';}document.addEventListener('v9-hands',e=>{if(count!==e.detail){count=e.detail;handText();}});document.addEventListener('rafiq-stop-camera',()=>{count=0;handText();});window.addEventListener('hashchange',()=>{if(location.hash!=='#/sign'){count=0;handText();}});handText();
 // User chooses preferred layout, not disability classification. Favorites never hide tools.
 const order={all:['sign','chat','read','meds','voice','access'],vision:['read','voice','meds','access','chat','sign'],hearing:['chat','sign','access','meds','read','voice'],simple:['meds','read','chat','access','sign','voice']};
 const readPref=Rafiq.store.get('ui-v9',{});let mode=Object.hasOwn(order,readPref.mode)?readPref.mode:'all';let fav=Array.isArray(readPref.fav)?readPref.fav.filter(k=>order.all.includes(k)):[];const dialog=$('v9-mode-dialog');
 function layout(){root.dataset.uiMode=mode;const list=$('v9-tools');const keys=[...new Set([...fav,...order[mode]])];keys.forEach(k=>{const el=list.querySelector(`[data-tool="${k}"]`);if(el)list.append(el);});$$('[data-fav]').forEach(b=>{const yes=fav.includes(b.dataset.fav);b.setAttribute('aria-pressed',String(yes));b.setAttribute('aria-label',T(yes?'إزالة من المفضلة':'إضافة للمفضلة'));});$$('[data-v9-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v9Mode===mode)));}
 function save(){Rafiq.store.set('ui-v9',{mode,fav});layout();}
 $('v9-mode-open').onclick=()=>dialog.showModal();$('v9-mode-close').onclick=()=>dialog.close();$$('[data-v9-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.v9Mode;save();dialog.close();});$$('[data-fav]').forEach(b=>b.onclick=()=>{const k=b.dataset.fav;fav=fav.includes(k)?fav.filter(x=>x!==k):[...fav,k];save();b.focus();});layout();
 // A compact read-only preview from the existing medication engine, never a new schedule calculation.
 function homeNext(){const out=$('v9-home-next'),card=$('next-card');const h=card.querySelector('h2');const label=$('med-count-label').textContent.trim();const value=label?T(label):(h?T(h.textContent.trim()):T('لا توجد جرعة قادمة اليوم'));if(out.textContent!==value)out.textContent=value;}
 homeNext();setInterval(homeNext,1500);
 document.addEventListener('rafiq-language',()=>{layout();setStep(step);handText();homeNext();$('a-command').disabled=Rafiq.lang!=='ar';$('v9-command-note').hidden=Rafiq.lang==='ar';});
 $('v9-backup').onclick=()=>{try{const data={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k?.startsWith('sanad:'))data[k]=JSON.parse(localStorage.getItem(k));}const url=URL.createObjectURL(new Blob([JSON.stringify({format:'rafiq-local-backup',version:1,data},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='rafiq-backup-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);Rafiq.toast('تم تنزيل النسخة الاحتياطية');}catch{Rafiq.toast('تعذّر الحفظ');}};
})();
