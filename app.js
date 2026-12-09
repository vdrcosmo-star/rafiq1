'use strict';
/* ============================================================
   رفيق — المنطق
   الجزء الأول: منطق نقي (قابل للاختبار بدون DOM)
   الجزء الثاني: الواجهة
   ============================================================ */

const Logic = (() => {
  /* ---------- أدوات ---------- */
  const norm = (s) => String(s || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/\s+/g, ' ')
    .trim();

  /* ---------- قاموس الإشارات ---------- */
  // key = نمط الأصابع (إبهام، سبابة، وسطى، بنصر، خنصر) | اتجاه اليد (u لأعلى، d لأسفل، s جانبًا).
  // بدون |اتجاه = أي اتجاه. P111 = دائرة بالإبهام والسبابة مع فرد الأصابع الثلاث الأخرى.
  // العناصر التي key فيها null عبارات جاهزة تُضاف بالضغط على البطاقة فقط (بدون كاميرا).
  const SIGN_CATS = {
    cam: 'بالكاميرا', emergency: 'طوارئ وصحة', daily: 'احتياجات يومية', polite: 'تحية ومجاملة',
    talk: 'تواصل وأسئلة', go: 'أماكن ومواصلات', money: 'مال وتسوق',
  };
  // [المعرّف، المفتاح، الكلمة، الأيقونة، الفئة، طريقة الإشارة]
  const SIGNS = [
    ['hello', '11111', 'مرحباً', '✋', 'polite', 'افتح كفك بالكامل وأصابعك مفرودة'],
    ['bye', '11111|s', 'مع السلامة', '👋', 'polite', 'افتح كفك وأمِلْه للجانب كأنك تلوّح'],
    ['thanks', '10000', 'شكراً', '👍', 'polite', 'ارفع إبهامك فقط'],
    ['peace', '01100', 'سلام', '✌️', 'polite', 'ارفع السبابة والوسطى على شكل V'],
    ['love', '11001', 'أحبك', '🤟', 'polite', 'افرد الإبهام والسبابة والخنصر'],
    ['wait', '01000', 'لحظة من فضلك', '☝️', 'polite', 'ارفع السبابة فقط'],
    [null, null, 'من فضلك', '🙏', 'polite', ''],
    [null, null, 'آسف', '🙇', 'polite', ''],
    [null, null, 'عفواً', '🤝', 'polite', ''],
    [null, null, 'صباح الخير', '☀️', 'polite', ''],
    [null, null, 'مساء الخير', '🌙', 'polite', ''],
    ['yes', '00000', 'نعم', '✊', 'talk', 'اقبض يدك قبضة مغلقة'],
    ['no', '10000|d', 'لا', '👎', 'talk', 'اقبض يدك وأشِر بإبهامك لأسفل'],
    ['fine', '10000|s', 'أنا بخير', '🙂', 'talk', 'أمِلْ إبهامك للجانب'],
    ['ok', 'P111', 'تمام', '👌', 'talk', 'اجمع الإبهام والسبابة في دائرة وافرد باقي الأصابع'],
    ['calm', '11111|d', 'اهدأ من فضلك', '🤚', 'talk', 'افتح كفك وأنزلها لأسفل'],
    ['call', '10001', 'اتصل بي', '🤙', 'talk', 'افرد الإبهام والخنصر فقط'],
    [null, null, 'أنا أصم ولا أسمع', '🧏', 'talk', ''],
    [null, null, 'تحدّث ببطء من فضلك', '🐢', 'talk', ''],
    [null, null, 'أعد من فضلك', '🔁', 'talk', ''],
    [null, null, 'لا أفهم', '❓', 'talk', ''],
    [null, null, 'اكتب لي من فضلك', '📝', 'talk', ''],
    [null, null, 'هل تعرف لغة الإشارة؟', '💬', 'talk', ''],
    ['help', '01110', 'أحتاج مساعدة', '🆘', 'emergency', 'ارفع السبابة والوسطى والبنصر'],
    [null, null, 'أحتاج إسعافاً', '🚑', 'emergency', ''],
    [null, null, 'اتصل بالشرطة', '🚓', 'emergency', ''],
    [null, null, 'هناك حريق', '🔥', 'emergency', ''],
    [null, null, 'أنا في خطر', '⚠️', 'emergency', ''],
    [null, null, 'أحتاج طبيباً', '👨‍⚕️', 'emergency', ''],
    [null, null, 'أشعر بألم', '🤕', 'emergency', ''],
    [null, null, 'أحتاج دواءً', '💊', 'emergency', ''],
    [null, null, 'عندي حساسية', '🤧', 'emergency', ''],
    [null, null, 'أنا تائه', '🧭', 'emergency', ''],
    ['water', '10001|s', 'أريد ماءً', '💧', 'daily', 'أمِلْ الإبهام والخنصر كأنك تشرب'],
    ['food', '11100', 'أريد طعاماً', '🍽️', 'daily', 'افرد الإبهام والسبابة والوسطى'],
    ['toilet', '00001', 'دورة المياه', '🚻', 'daily', 'ارفع الخنصر فقط'],
    [null, null, 'أنا متعب', '😴', 'daily', ''],
    [null, null, 'الجو حار جداً', '🥵', 'daily', ''],
    [null, null, 'أحتاج مكاناً للجلوس', '💺', 'daily', ''],
    [null, null, 'أحتاج شاحن هاتف', '🔋', 'daily', ''],
    [null, null, 'هل يوجد واي فاي؟', '📶', 'daily', ''],
    ['here', '01000|d', 'هنا', '👇', 'go', 'أشِر بالسبابة إلى أسفل'],
    ['there', '01000|s', 'هناك', '👉', 'go', 'أشِر بالسبابة إلى الجانب'],
    [null, null, 'أين المستشفى؟', '🏥', 'go', ''],
    [null, null, 'أين الصيدلية؟', '⚕️', 'go', ''],
    [null, null, 'أين المحطة؟', '🚉', 'go', ''],
    [null, null, 'أريد سيارة أجرة', '🚕', 'go', ''],
    [null, null, 'أريد الذهاب إلى هنا', '📍', 'go', ''],
    [null, null, 'كم السعر؟', '💰', 'money', ''],
    [null, null, 'هذا غالٍ', '💸', 'money', ''],
    [null, null, 'أريد الدفع بالبطاقة', '💳', 'money', ''],
    [null, null, 'أريد إيصالاً', '🧾', 'money', ''],
    [null, null, 'أين الصراف الآلي؟', '🏧', 'money', ''],
    ['thanks2', '11111+11111', 'شكراً جزيلاً', '🙏', 'polite', 'افرد كلتا يديك مفتوحتين أمام الكاميرا'],
    ['great', '10000+10000', 'ممتاز', '👏', 'talk', 'ارفع إبهامي اليدين معاً'],
    ['emerg', '00000+00000', 'حالة طارئة', '🚨', 'emergency', 'اقبض كلتا يديك قبضتين مغلقتين'],
  ].map(([id, key, word, emoji, cat, how], i) => ({ id: id || 'c' + i, key, word, emoji, cat, how }));

  /* تحويل معالم اليد (21 نقطة من MediaPipe) إلى مفتاح: نمط الأصابع + اتجاه اليد */
  function handKey(lm) {
    if (!lm || lm.length < 21) return null;
    const d = (a, b) => Math.hypot(lm[a].x - lm[b].x, lm[a].y - lm[b].y);
    const palm = d(0, 9);
    if (!palm || palm < 0.05) return null; // اليد بعيدة أو غير واضحة
    const ext = (tip, pip) => d(tip, 0) > d(pip, 0) * 1.15;
    const f = [d(4, 5) > palm * 0.6, ext(8, 6), ext(12, 10), ext(16, 14), ext(20, 18)];
    const dx = lm[9].x - lm[0].x, dy = lm[9].y - lm[0].y;
    const dir = Math.abs(dy) >= Math.abs(dx) * 0.9 ? (dy < 0 ? 'u' : 'd') : 's';
    if (d(4, 8) < palm * 0.3 && f[2] && f[3] && f[4]) return 'P111|' + dir;
    return f.map((b) => (b ? '1' : '0')).join('') + '|' + dir;
  }
  const signFor2 = (k1, k2) => (k1 && k2 ? SIGNS.find((s) => s.key === [k1.split('|')[0], k2.split('|')[0]].sort().join('+')) || null : null);
  /* بصمة اليد: 20 نقطة بالنسبة للمعصم ومقسومة على حجم الكف (لتدريب إشارات شخصية) */
  function handVec(lm) {
    if (!lm || lm.length < 21) return null;
    const palm = Math.hypot(lm[9].x - lm[0].x, lm[9].y - lm[0].y);
    if (!palm || palm < 0.05) return null;
    const v = [];
    for (let i = 1; i < 21; i++) v.push((lm[i].x - lm[0].x) / palm, (lm[i].y - lm[0].y) / palm);
    return v;
  }
  function vecDist(a, b) {
    let s = 0;
    for (let i = 0; i < a.length; i += 2) s += Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1]);
    return s / (a.length / 2);
  }
  const signFor = (k) => (!k ? null : SIGNS.find((s) => s.key === k) || SIGNS.find((s) => s.key === k.split('|')[0]) || null);

  const CATS = {
    paper: { n: 'ورق وكرتون', i: '📄', hex: '#2563eb', bin: 'حاوية الورق' },
    plastic: { n: 'بلاستيك', i: '🧴', hex: '#eab308', bin: 'حاوية البلاستيك' },
    glass: { n: 'زجاج', i: '🍾', hex: '#16a34a', bin: 'حاوية الزجاج' },
    metal: { n: 'معادن', i: '🥫', hex: '#64748b', bin: 'حاوية المعادن' },
    organic: { n: 'عضوية', i: '🍎', hex: '#92400e', bin: 'حاوية العضوي / سماد' },
    ewaste: { n: 'إلكترونيات وبطاريات', i: '🔋', hex: '#dc2626', bin: 'نقطة تجميع خاصة' },
    hazard: { n: 'مواد خطرة', i: '☣️', hex: '#7c3aed', bin: 'نقطة تجميع خاصة' },
    textile: { n: 'ملابس وأقمشة', i: '👕', hex: '#db2777', bin: 'تبرّع / حاوية الملابس' },
    general: { n: 'مخلفات عامة', i: '🗑️', hex: '#374151', bin: 'الحاوية العامة' },
  };

  // [الاسم، الأيقونة، الفئة، طريقة التجهيز والتخلص، فكرة لإعادة الاستخدام]
  const WASTE = [
    ['زجاجة مياه بلاستيك', '🧴', 'plastic', 'أفرغها واشطفها واضغطها ثم أعد الغطاء.', 'أصيص زرع، حصالة، أو منظّم أقلام.'],
    ['كيس بلاستيك', '🛍️', 'plastic', 'اجمعها نظيفة وجافة داخل كيس واحد.', 'أعد استخدامها كأكياس قمامة أو للتسوّق.'],
    ['علبة عصير كرتون', '🧃', 'general', 'يصعب فصل طبقاتها؛ اسأل أقرب مركز تدوير عن استقبالها.', 'اقطعها وصنع منها حافظة أقلام.'],
    ['جريدة أو مجلة', '📰', 'paper', 'احتفظ بها جافة وغير ملوثة بالطعام.', 'ورق تغليف أو تلميع الزجاج.'],
    ['كرتونة', '📦', 'paper', 'افردها وأزل الأشرطة اللاصقة وأبقها جافة.', 'صندوق تخزين أو ألعاب للأطفال.'],
    ['كتب ودفاتر قديمة', '📚', 'paper', 'تبرّع بها أولاً، وإلا ضعها مع الورق.', 'تبرّع للمكتبات والمدارس.'],
    ['كوب ورقي للقهوة', '☕', 'general', 'بطانته البلاستيكية تمنع تدويره غالباً؛ أفرغه وضعه في العام.', 'أصيص لشتلات صغيرة.'],
    ['علبة بيتزا مدهونة بالزيت', '🍕', 'general', 'اقطع الجزء النظيف للورق، والمتّسخ للعام.', 'استخدم الجزء النظيف كأوراق رسم.'],
    ['زجاجة زجاج', '🍾', 'glass', 'اشطفها وانزع الغطاء. لا تحتاج لنزع الملصق.', 'مزهرية أو حامل شمعة أو عبوة عصير منزلي.'],
    ['برطمان مربى', '🫙', 'glass', 'اشطفه ونظّفه جيداً قبل الرمي.', 'تخزين التوابل والحبوب.'],
    ['زجاج مكسور أو مرايا', '🪞', 'general', 'لُفّه بورق سميك واكتب عليه «زجاج مكسور» لحماية عمال النظافة.', 'لا يُنصح بإعادة استخدامه.'],
    ['علبة مشروبات غازية', '🥫', 'metal', 'أفرغها واضغطها لتوفير المساحة.', 'أصيص أو حامل أقلام.'],
    ['علبة معلبات (تونة / فول)', '🥫', 'metal', 'اشطفها وأبقِ الغطاء مثنياً للداخل بحذر.', 'حامل شموع أو أدوات مكتبية.'],
    ['ورق ألومنيوم', '🧻', 'metal', 'نظّفه من الطعام وكوّره في كرة كبيرة.', 'لتنظيف أسطح الشوايات.'],
    ['قشر فاكهة وخضار', '🍌', 'organic', 'اجمعه بعيداً عن البلاستيك؛ مناسب للسماد.', 'سماد طبيعي للنباتات.'],
    ['بقايا طعام', '🍲', 'organic', 'تخلّص من السوائل أولاً ثم ضعها في العضوي.', 'تحويلها لسماد منزلي (كومبوست).'],
    ['بقايا قهوة وشاي', '☕', 'organic', 'مناسبة للعضوي أو للسماد مباشرة.', 'تسميد النباتات وطرد الحشرات.'],
    ['قشر بيض', '🥚', 'organic', 'اسحقه قبل الرمي.', 'مصدر كالسيوم لتربة النباتات.'],
    ['بطارية AA / AAA', '🔋', 'ewaste', 'لا ترمها مع القمامة. اجمعها في علبة واسأل عن مراكز التجميع أو متاجر الإلكترونيات.', 'استخدم بطاريات قابلة للشحن مستقبلاً.'],
    ['موبايل قديم', '📱', 'ewaste', 'امسح بياناتك أولاً ثم سلّمه لمركز تدوير إلكترونيات أو وكيل.', 'تبرّع به أو حوّله لكاميرا مراقبة منزلية.'],
    ['شاحن وكابلات', '🔌', 'ewaste', 'اجمعها وسلّمها مع النفايات الإلكترونية.', 'نظّم بها الأسلاك أو تبرّع بالصالح منها.'],
    ['أجهزة كهربائية صغيرة', '🔧', 'ewaste', 'اسأل عن مراكز إصلاح أو تدوير قبل رميها.', 'قد يمكن إصلاحها أو بيع قطعها.'],
    ['لمبة موفرة (فلورسنت)', '💡', 'hazard', 'تحتوي على الزئبق؛ لا تكسرها وسلّمها لنقطة تجميع.', 'لا يُنصح بإعادة الاستخدام.'],
    ['زيت طعام مستعمل', '🛢️', 'hazard', 'لا تصبّه في المجاري. اجمعه في زجاجة محكمة وسلّمه لجهة تجميع الزيوت.', 'يُحوَّل إلى وقود حيوي عبر الجهات المتخصصة.'],
    ['علبة دهان أو سبراي', '🎨', 'hazard', 'اتركها مغلقة وسلّمها لنقطة تجميع المواد الخطرة.', 'تبرّع بالدهان الزائد لجيرانك.'],
    ['أدوية منتهية', '💊', 'hazard', 'لا ترمها في المرحاض. اسأل الصيدلية عن استقبالها.', 'لا يُنصح بإعادة الاستخدام.'],
    ['ملابس قديمة', '👕', 'textile', 'تبرّع بالصالح منها لجمعية أو أسرة محتاجة.', 'قصّها لقطع تنظيف أو حقائب قماش.'],
    ['حذاء قديم', '👟', 'textile', 'تبرّع به إن كان صالحاً.', 'أصيص زرع مبتكر.'],
    ['حفاضات', '🍼', 'general', 'اربطها في كيس مغلق قبل الرمي.', '—'],
    ['كمامات وقفازات', '😷', 'general', 'اقطع الأربطة واربطها في كيس مغلق.', '—'],
    ['مناديل ورقية مستعملة', '🧻', 'general', 'تُرمى في العامة لأنها ملوثة.', '—'],
    ['كوب فوم (ستايروفوم)', '🥤', 'general', 'غالباً لا يُعاد تدويره؛ قلّل استخدامه واختر بدائل.', 'استبدله بكوب قابل لإعادة الاستخدام.'],
  ].map(([name, emoji, cat, how, reuse]) => ({ name, emoji, cat, how, reuse }));

  function searchWaste(q, cat) {
    const nq = norm(q);
    return WASTE.filter((w) => (cat === 'all' || w.cat === cat) &&
      (!nq || norm(w.name).includes(nq) || norm(CATS[w.cat].n).includes(nq) || norm(w.how).includes(nq)));
  }

  return { norm, SIGNS, signFor, signFor2, handKey, handVec, vecDist, SIGN_CATS, CATS, WASTE, searchWaste };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Logic;

/* ============================================================
   الواجهة
   ============================================================ */
if (typeof document !== 'undefined') {
  (function () {
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const {esc,store,announce,toast,speak,T,LOCALES,SPEECH,dirOf,translateDom}=window.Rafiq;
    let lang=Rafiq.lang;
    const root = document.documentElement;
    function downloadFile(name,data,type){const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(()=>{});

    /* ===================== الإعدادات ===================== */
    const prefs = Object.assign({ theme: 'auto', scale: 1, motion: false, voice: true, sound: true, repeat: 10, maxAlerts: 4, snooze: 10, volume: 85, vibrate: true, tone: 'alarm', duration: 30 }, store.get('prefs', {}));
    const mqDark = matchMedia('(prefers-color-scheme: dark)');
    const mqMotion = matchMedia('(prefers-reduced-motion: reduce)');

    function applyPrefs() {
      const t = prefs.theme === 'auto' ? (mqDark.matches ? 'dark' : 'light') : prefs.theme;
      root.setAttribute('data-theme', t);
      root.style.setProperty('--fs', prefs.scale);
      root.setAttribute('data-motion', prefs.motion || mqMotion.matches ? 'reduced' : 'full');
      const meta = $('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', t === 'dark' ? '#0a111e' : t === 'contrast' ? '#000000' : '#00746f');
      $('#scale-val').textContent = Math.round(prefs.scale * 100) + '%';
      const tt = $('#theme-toggle');
      if (tt) {
        const isDark = t === 'dark';
        tt.setAttribute('aria-pressed', String(isDark));
        tt.setAttribute('aria-label', isDark ? 'العودة إلى الوضع الفاتح' : 'تفعيل الوضع الداكن');
        tt.title = isDark ? 'الوضع الفاتح' : 'الوضع الداكن';
        translateDom();
      }
      $$('input[name="theme"]').forEach((r) => { r.checked = r.value === prefs.theme; });
      $('#t-motion').checked = prefs.motion;
      $('#t-voice').checked = prefs.voice;
      $('#t-sound').checked = prefs.sound;
      $('#t-repeat').value = prefs.repeat; $('#t-max').value = prefs.maxAlerts; $('#t-snooze').value = prefs.snooze; $('#t-volume').value = prefs.volume; $('#t-vibrate').checked = prefs.vibrate; $('#t-tone').value = prefs.tone; $('#t-duration').value = prefs.duration; $('#t-volume-value').textContent = prefs.volume + '%';
      store.set('prefs', {...store.get('prefs',{}), ...prefs, lang:store.get('prefs',{}).lang||Rafiq.lang});
    }
    mqDark.addEventListener && mqDark.addEventListener('change', () => { if (prefs.theme === 'auto') applyPrefs(); });

    const dlg = $('#settings');
    const openDlg = () => { dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', ''); };
    const closeDlg = () => { dlg.close ? dlg.close() : dlg.removeAttribute('open'); };
    $('#open-settings').addEventListener('click', openDlg);
    $('#close-settings').addEventListener('click', closeDlg);
    dlg.addEventListener('click', (e) => { if (e.target === dlg) closeDlg(); });
    $('#theme-toggle').addEventListener('click', () => {
      prefs.theme = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyPrefs();
      announce(prefs.theme === 'dark' ? 'تم تفعيل الوضع الداكن' : 'تم تفعيل الوضع الفاتح');
    });
    $$('input[name="theme"]').forEach((r) => r.addEventListener('change', () => { prefs.theme = r.value; applyPrefs(); }));
    $('#f-inc').addEventListener('click', () => { prefs.scale = Math.min(1.6, +(prefs.scale + 0.125).toFixed(3)); applyPrefs(); });
    $('#f-dec').addEventListener('click', () => { prefs.scale = Math.max(0.875, +(prefs.scale - 0.125).toFixed(3)); applyPrefs(); });
    $('#a-large').addEventListener('click', () => { prefs.theme = 'contrast'; prefs.scale = 1.5; prefs.motion = true; applyPrefs(); announce('تم تكبير الخط وتفعيل التباين العالي'); });
    $('#a-normal').addEventListener('click', () => { prefs.theme = 'auto'; prefs.scale = 1; prefs.motion = false; applyPrefs(); announce('تمت استعادة المظهر الافتراضي'); });
    $('#a-settings').addEventListener('click', openDlg);
    $('#home-settings').addEventListener('click', openDlg);
    $('#home-large').addEventListener('click', () => $('#a-large').click());
    $('#f-reset').addEventListener('click', () => { prefs.scale = 1; applyPrefs(); });
    $('#t-motion').addEventListener('change', (e) => { prefs.motion = e.target.checked; applyPrefs(); });
    $('#t-voice').addEventListener('change', (e) => { prefs.voice = e.target.checked; applyPrefs(); });
    $('#t-sound').addEventListener('change', (e) => { prefs.sound = e.target.checked; applyPrefs(); });

    ['repeat','maxAlerts','snooze','volume'].forEach((key,i) => { const el = $(`#t-${['repeat','max','snooze','volume'][i]}`); el.addEventListener('change', () => {prefs[key] = Number(el.value); applyPrefs();}); });
    $('#t-vibrate').addEventListener('change', e => {prefs.vibrate=e.target.checked; applyPrefs();});
    $('#t-tone').addEventListener('change', e => { prefs.tone = e.target.value; applyPrefs(); });
    $('#t-duration').addEventListener('change', e => { prefs.duration = Number(e.target.value); applyPrefs(); });
    $('#t-volume').addEventListener('input', e => { prefs.volume = Number(e.target.value); $('#t-volume-value').textContent = prefs.volume + '%'; store.set('prefs', {...store.get('prefs',{}), ...prefs, lang:store.get('prefs',{}).lang||Rafiq.lang}); });
    /* ===================== الراوتر ===================== */
    const ROUTES = { home: 'الرئيسية', sign: 'مترجم الإشارة', waste: 'دليل الفرز', access: 'مساعد الوصول', meds: 'مواعيد الدواء' };
    let firstRoute = true;
    function route() {
      let r = location.hash.replace(/^#\/?/, '') || 'home';
      if (!ROUTES[r]) r = 'home';
      $$('.view').forEach((v) => {
        const show = v.dataset.route === r;
        v.hidden = !show;
        v.classList.remove('enter');
        if (show) { void v.offsetWidth; v.classList.add('enter'); }
      });
      $$('[data-nav]').forEach((a) => {
        if (a.dataset.nav === r) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
      document.title = (r === 'home' ? '' : T(ROUTES[r]) + ' — ') + (lang === 'ar' ? 'رفيق | RAFIQ — معك في كل خطوة' : 'RAFIQ');
      if (r !== 'sign') Sign.stop();
      if (r === 'meds') Meds.render();
      window.scrollTo({ top: 0, behavior: root.getAttribute('data-motion') === 'reduced' ? 'auto' : 'smooth' });
      if (!firstRoute) {
        const h = $('h1', $(`.view[data-route="${r}"]`));
        if (h) h.focus({ preventScroll: true });
        announce(T('تم الانتقال إلى {r}',{r:T(ROUTES[r])}));
      }
      firstRoute = false;
    }
    window.addEventListener('hashchange', route);
    $('.skip-link').addEventListener('click', e => { e.preventDefault(); $('#main').focus(); $('#main').scrollIntoView({block:'start',behavior:'instant'}); });

    /* ===================== مترجم الإشارة ===================== */
    const Sign = (() => {
      const CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1646424915/';
      const CONN = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
      const HOLD = 14;
      const video = $('#video'), canvas = $('#overlay'), ctx = canvas.getContext('2d');
      const camBox = $('#cam'), statusEl = $('#cam-status'), toggle = $('#cam-toggle');
      const dEmoji = $('#d-emoji'), dWord = $('#d-word'), dFill = $('#d-fill');
      const sentEl = $('#sentence');
      let hands = null, stream = null, running = false, busy = false, raf = 0;
      let cand = null, count = 0, lastWord = null, lastAt = 0, startToken=0;
      let words = [];
      let customs = store.get('customs', []);   // [{id, word, vec|null}]
      let favs = store.get('favs', []);
      let hist = store.get('hist', []);
      let rec = null;                            // تسجيل إشارة شخصية
      const win = [], seen = {};                 // نافذة تصويت لتثبيت التعرف
      const learn = { on: false, target: null, score: 0, lock: false };

      let lastStatus = null;
      const setStatus = (msg, err) => { lastStatus = [msg, !!err]; statusEl.textContent = T(msg); statusEl.classList.toggle('err', !!err); };

      function renderSentence() {
        sentEl.textContent = words.map((x) => T(x)).join(' ');
      }
      function addWord(w, quiet) {
        words.push(w);
        renderSentence();
        sentEl.classList.remove('pop'); void sentEl.offsetWidth; sentEl.classList.add('pop');
        if (!quiet) { announce(T('أُضيفت الكلمة: {w}', { w: T(w) })); if (navigator.vibrate) navigator.vibrate(40); }
      }

      function loadScript(src) {
        return new Promise((res, rej) => {
          if ($(`script[src="${src}"]`)) return res();
          const s = document.createElement('script');
          s.src = src; s.crossOrigin = 'anonymous';
          s.onload = res; s.onerror = () => {s.remove();rej(new Error('load'));};
          document.head.appendChild(s);
        });
      }

      async function ensureModel() {
        if (hands) return;
        await loadScript(CDN + 'hands.js');
        if (!window.Hands) throw new Error('nomodel');
        hands = new window.Hands({ locateFile: (f) => CDN + f });
        hands.setOptions({ maxNumHands: 2, modelComplexity: 1, minDetectionConfidence: 0.7, minTrackingConfidence: 0.6 });
        hands.onResults(onResults);
      }

      function resetDetect() {
        cand = null; count = 0; dFill.style.width = '0';
        dEmoji.textContent = '🖐️'; dWord.textContent = running ? T('ضع يدك أمام الكاميرا') : T('الكاميرا متوقفة');
      }

      function onResults(res) {
        if (!running) return;
        if (video.videoWidth && canvas.width !== video.videoWidth) { canvas.width = video.videoWidth; canvas.height = video.videoHeight; }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const hs = (res.multiHandLandmarks || []).slice(0, 2);document.dispatchEvent(new CustomEvent('v9-hands',{detail:hs.length}));
        if (!hs.length) { win.length = 0; resetDetect(); return; }

        ctx.lineWidth = Math.max(2, canvas.width / 220);
        ctx.strokeStyle = '#22d3ee';
        hs.forEach((lm) => {
          CONN.forEach(([a, b]) => {
            ctx.beginPath();
            ctx.moveTo(lm[a].x * canvas.width, lm[a].y * canvas.height);
            ctx.lineTo(lm[b].x * canvas.width, lm[b].y * canvas.height);
            ctx.stroke();
          });
          ctx.fillStyle = '#fff';
          lm.forEach((p) => { ctx.beginPath(); ctx.arc(p.x * canvas.width, p.y * canvas.height, Math.max(3, canvas.width / 190), 0, 7); ctx.fill(); });
        });

        const v0 = Logic.handVec(hs[0]);
        if (rec && rec.collecting && v0) rec.frames.push(v0);

        /* الأولوية: إشارة شخصية، ثم إشارة بكلتا اليدين، ثم إشارة يد واحدة */
        let sign = null;
        if (v0 && customs.length) {
          let best = null, bd = 0.3;
          customs.forEach((c) => { if (c.vec) { const d = Logic.vecDist(v0, c.vec); if (d < bd) { bd = d; best = c; } } });
          if (best) sign = { id: best.id, word: best.word, emoji: '⭐' };
        }
        if (!sign && hs.length === 2) sign = Logic.signFor2(Logic.handKey(hs[0]), Logic.handKey(hs[1]));
        if (!sign) sign = Logic.signFor(Logic.handKey(hs[0]));

        /* تصويت على آخر 7 إطارات لتقليل الوميض */
        win.push(sign ? sign.id : null);
        if (win.length > 7) win.shift();
        if (sign) seen[sign.id] = sign;
        const tally = {};
        win.forEach((x) => { if (x) tally[x] = (tally[x] || 0) + 1; });
        const bestId = Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0];
        if (!bestId || tally[bestId] < 5) {
          cand = null; count = 0; dFill.style.width = '0'; dEmoji.textContent = '🖐️';
          dWord.textContent = win.length >= 5 ? T('إشارة غير معروفة') : T('ضع يدك أمام الكاميرا');
          return;
        }
        const st = seen[bestId];
        dEmoji.textContent = st.emoji; dWord.textContent = T(st.word);
        if (cand === st.id) count++; else { cand = st.id; count = 1; }
        dFill.style.width = Math.min(100, (count / HOLD) * 100) + '%';
        if (learn.on) { learnCheck(st); return; }
        if (count >= HOLD) {
          const now = Date.now();
          if (lastWord !== st.id || now - lastAt > 2200) { addWord(st.word); lastWord = st.id; lastAt = now; }
          count = 0;
        }
      }

      /* وضع التعلّم */
      function renderLearn() {
        $('#l-body').hidden = !learn.on;
        $('#l-hint').hidden = learn.on;
        $('#l-toggle').textContent = learn.on ? T('إنهاء التحدي') : T('ابدأ التحدي');
        if (!learn.on || !learn.target) return;
        $('#l-emoji').textContent = learn.target.emoji;
        $('#l-word').textContent = T(learn.target.word);
        $('#l-how').textContent = T(learn.target.how);
        $('#l-score').textContent = T('النقاط: {n}', { n: learn.score });
        $('#l-fb').textContent = ''; $('#l-fb').className = 'l-fb';
      }
      function nextTarget() {
        const pool = Logic.SIGNS.filter((s) => s.key);
        let t;
        do { t = pool[Math.floor(Math.random() * pool.length)]; } while (pool.length > 1 && learn.target && t.id === learn.target.id);
        learn.target = t; learn.lock = false; win.length = 0; count = 0;
        renderLearn();
      }
      function learnCheck(st) {
        if (count < 8 || learn.lock) return;
        const fb = $('#l-fb');
        if (st.id === learn.target.id) {
          learn.score++; learn.lock = true;
          fb.textContent = T('✔ صحيح! أحسنت'); fb.className = 'l-fb ok';
          setTimeout(() => { if (learn.on) nextTarget(); }, 1000);
        } else {
          fb.textContent = T('إشارتك الحالية: {w}. حاول مرة أخرى.', { w: T(st.word) }); fb.className = 'l-fb no';
        }
        $('#l-score').textContent = T('النقاط: {n}', { n: learn.score });
      }

      async function loop() {
        if (!running) return;
        if (video.readyState >= 2 && !busy) {
          busy = true;
          try { await hands.send({ image: video }); } catch (e) { /* تجاهل إطار فاشل */ }
          busy = false;
        }
        if(running)raf = requestAnimationFrame(loop);
      }

      async function start() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setStatus('متصفحك لا يدعم الكاميرا. جرّب متصفحاً حديثاً أو افتح الموقع عبر https أو localhost.', true); return;
        }
        const token = ++startToken;
        toggle.disabled = true;
        setStatus('جاري تجهيز الكاميرا والنموذج… قد يستغرق ذلك لحظات.');
        try {
          await ensureModel();
          if (token !== startToken) return;
          const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
          if (token !== startToken) { s.getTracks().forEach(t => t.stop()); return; }
          stream = s;
        } catch (e) {
          toggle.disabled = false;
          if (e && e.name === 'NotAllowedError') setStatus('تم رفض إذن الكاميرا. اسمح بالوصول من إعدادات المتصفح ثم أعد المحاولة. يمكنك استخدام القاموس بالضغط على البطاقات.', true);
          else if (e && e.name === 'NotFoundError') setStatus('لم يتم العثور على كاميرا في جهازك.', true);
          else if (e && (e.message === 'load' || e.message === 'nomodel')) setStatus('تعذّر تحميل نموذج التعرف. تحقق من اتصالك بالإنترنت ثم أعد المحاولة.', true);
          else setStatus('تعذّر تشغيل الكاميرا. تأكد من أنها غير مستخدمة في تطبيق آخر.', true);
          if (stream) stop();
          return;
        }
        video.srcObject = stream;
        try { await video.play(); } catch (e) { /* قد يبدأ تلقائياً */ }
        if(token!==startToken)return;
        running = true;
        camBox.classList.add('on');
        toggle.textContent = T('إيقاف الكاميرا');
        toggle.disabled = false;
        setStatus('الكاميرا تعمل. أظهر إشارة وثبّتها لحظة.');
        announce('تم تشغيل الكاميرا');
        resetDetect();
        loop();
      }

      function stop() {
        document.dispatchEvent(new CustomEvent('v9-hands',{detail:0}));
        startToken++; rec=null; win.length=0;
        running = false;
        cancelAnimationFrame(raf);
        if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
        video.srcObject = null;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        camBox.classList.remove('on');
        toggle.textContent = T('تشغيل الكاميرا');
        toggle.disabled = false;
        if (!statusEl.classList.contains('err')) setStatus('الكاميرا متوقفة.');
        resetDetect();
      }

      document.addEventListener('rafiq-stop-camera',stop);
      window.addEventListener('pagehide',stop);
      toggle.addEventListener('click', () => { statusEl.classList.remove('err'); running ? stop() : start(); });
      document.addEventListener('visibilitychange', () => { if (document.hidden && (running || toggle.disabled)) { stop(); toast(T('أُوقفت الكاميرا لأنك غادرت الصفحة')); } });

      /* قاموس الإشارات */
      const dChips = $('#d-chips'), dictEl = $('#dict');
      let dcat = 'all';
      const allSigns = () => Logic.SIGNS.concat(customs.map((c) => ({ id: c.id, key: c.vec ? 'custom' : null, word: c.word, emoji: c.vec ? '⭐' : '💬', cat: 'mine', how: '', custom: true })));
      function renderChips() {
        const cats = Object.entries(Logic.SIGN_CATS).map(([k, n]) => [k, T(n)]).concat([['fav', T('⭐ المفضلة')], ['mine', T('✨ إضافاتي')]]);
        dChips.innerHTML = `<button type="button" class="chip" data-cat="all" aria-pressed="${dcat === 'all'}">${T("الكل")}</button>` +
          cats.map(([k, n]) => `<button type="button" class="chip" data-cat="${k}" aria-pressed="${dcat === k}">${esc(n)}</button>`).join('');
      }
      function renderDict() {
        const list = allSigns().filter((s) => dcat === 'all' || (dcat === 'cam' ? s.key : dcat === 'fav' ? favs.includes(s.word) : dcat === 'mine' ? s.custom : s.cat === dcat));
        if (!list.length) { dictEl.innerHTML = `<p class="muted" style="grid-column:1/-1">${esc(T('لا توجد عناصر هنا بعد. اضغط ☆ على أي بطاقة لإضافتها للمفضلة.'))}</p>`; return; }
        dictEl.innerHTML = list.map((s) => `
        <div class="sc">
          <button type="button" class="sign-card" data-w="${esc(s.word)}" aria-label="${esc(T(s.word))}. ${esc(T('اضغط لإضافتها للجملة'))}">
            <span class="e" aria-hidden="true">${s.emoji}</span>
            <span class="w">${esc(T(s.word))}</span>
            <span class="h">${esc(s.custom ? (s.key ? T('إشارتك الخاصة') : T('عبارتك الخاصة')) : s.key ? T(s.how) : T('عبارة جاهزة'))}</span>
            ${s.key ? '<span class="tag" aria-hidden="true">📷</span>' : ''}
          </button>
          <button type="button" class="fav" data-fav="${esc(s.word)}" aria-pressed="${favs.includes(s.word)}" aria-label="${esc(T('المفضلة'))}">${favs.includes(s.word) ? '★' : '☆'}</button>
        </div>`).join('');
      }
      dChips.addEventListener('click', (e) => {
        const b = e.target.closest('.chip'); if (!b) return;
        dcat = b.dataset.cat;
        $$('.chip', dChips).forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
        renderDict();
      });
      dictEl.addEventListener('click', (e) => {
        const fv = e.target.closest('.fav');
        if (fv) {
          const w = fv.dataset.fav;
          favs = favs.includes(w) ? favs.filter((x) => x !== w) : [...favs, w];
          store.set('favs', favs); renderDict();
          const nb = $$('.fav', dictEl).find((x) => x.dataset.fav === w); if (nb) nb.focus();
          return;
        }
        const b = e.target.closest('.sign-card'); if (b) addWord(b.dataset.w);
      });

      /* إشاراتي وعباراتي */
      const cList = $('#c-list'), cWord = $('#c-word');
      function renderCustoms() {
        cList.innerHTML = customs.map((c) => `<li class="med-item"><h3>${c.vec ? '📷' : '💬'} ${esc(c.word)}</h3><div class="row wrap-row"><button type="button" class="btn btn-sm btn-danger" data-del="${esc(c.id)}">${T("🗑 حذف")}</button></div></li>`).join('');
      }
      function addCustom(word, vec) {
        const w = word.trim().slice(0, 60);
        customs = customs.filter((c) => c.word !== w);
        customs.push({ id: 'u' + Date.now().toString(36), word: w, vec });
        store.set('customs', customs); renderCustoms(); renderDict(); cWord.value = '';
      }
      $('#c-phrase').addEventListener('click', () => {
        if (!cWord.value.trim()) { toast(T('اكتب الكلمة أو العبارة أولاً')); cWord.focus(); return; }
        addCustom(cWord.value, null); toast(T('تمت الإضافة'));
      });
      $('#c-rec').addEventListener('click', async () => {
        if (!cWord.value.trim()) { toast(T('اكتب الكلمة أو العبارة أولاً')); cWord.focus(); return; }
        if (rec) return;
        if (!running) await start();
        if (!running) return;
        rec = { word: cWord.value, frames: [], collecting: false };const record=rec;
        setStatus('ثبّت إشارتك أمام الكاميرا، سيبدأ التسجيل بعد 3 ثوانٍ.');
        setTimeout(() => { if (rec === record) { rec.collecting = true; setStatus('جاري التسجيل… ثبّت يدك.'); } }, 3000);
        setTimeout(() => {
          if(rec!==record)return;const r = rec; rec = null;
          if (!r || r.frames.length < 6) { setStatus('لم تظهر يدك بوضوح، حاول مرة أخرى.', true); return; }
          const n = r.frames.length, avg = r.frames[0].map((_, i) => r.frames.reduce((s, v) => s + v[i], 0) / n);
          addCustom(r.word, avg); setStatus('تم حفظ إشارتك. جرّبها الآن أمام الكاميرا.'); toast(T('تم حفظ الإشارة'));
        }, 4400);
      });
      cList.addEventListener('click', (e) => {
        const b = e.target.closest('[data-del]'); if (!b) return;
        customs = customs.filter((c) => c.id !== b.dataset.del); store.set('customs', customs); renderCustoms(); renderDict();
      });

      /* سجل الجمل */
      const histEl = $('#hist'), histBox = $('#hist-box');
      function renderHist() {
        histBox.hidden = !hist.length;
        histEl.innerHTML = hist.map((h, i) => `<button type="button" class="chip" data-h="${i}">${esc(h.map((x) => T(x)).join(' '))}</button>`).join('');
      }
      function pushHist() {
        if (!words.length) return;
        const k = words.join('|');
        hist = [words.slice(), ...hist.filter((h) => h.join('|') !== k)].slice(0, 10);
        store.set('hist', hist); renderHist();
      }
      histEl.addEventListener('click', (e) => {
        const b = e.target.closest('[data-h]'); if (!b) return;
        words = [...hist[+b.dataset.h]]; renderSentence(); speak(words.map((x) => T(x)).join(' '));
      });
      $('#hist-clear').addEventListener('click', () => { hist = []; store.set('hist', hist); renderHist(); });

      /* وضع التعلّم: الأزرار */
      $('#l-toggle').addEventListener('click', async () => {
        learn.on = !learn.on; learn.score = 0; learn.lock = false;
        if (learn.on) { nextTarget(); if (!running) await start(); } else renderLearn();
      });
      $('#l-skip').addEventListener('click', nextTarget);
      renderChips(); renderDict(); renderCustoms(); renderHist(); renderLearn();

      $('#s-sos').addEventListener('click',()=>window.RafiqEmergency(words.map(x=>T(x)).join(' ')));
      $('#s-speak').addEventListener('click', () => {
        if (!words.length) { toast(T('الجملة فارغة')); return; }
        pushHist();
        if (!speak(words.map((x) => T(x)).join(' '))) toast(T('متصفحك لا يدعم النطق الصوتي'));
      });
      $('#s-back').addEventListener('click', () => { words.pop(); renderSentence(); announce(T('تم حذف آخر كلمة')); });
      $('#s-clear').addEventListener('click', () => { words = []; renderSentence(); announce(T('تم مسح الجملة')); });
      $('#s-copy').addEventListener('click', async () => {
        const t = words.map((x) => T(x)).join(' ');
        if (!t) { toast(T('لا يوجد نص لنسخه')); return; }
        pushHist();
        try { await navigator.clipboard.writeText(t); toast(T('تم نسخ الجملة')); }
        catch (e) {
          const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
          try { document.execCommand('copy'); toast(T('تم نسخ الجملة')); } catch (_) { toast(T('تعذّر النسخ')); }
          ta.remove();
        }
      });

      function relang() {
        if (lastStatus) setStatus(lastStatus[0], lastStatus[1]);
        toggle.textContent = running ? T('إيقاف الكاميرا') : T('تشغيل الكاميرا');
        renderSentence(); renderChips(); renderDict(); renderCustoms(); renderHist(); renderLearn();

        if (lastStatus && !running) resetDetect();
      }
      return { stop, relang };
    })();

    /* ===================== دليل الفرز ===================== */
    (function Waste() {
      const grid = $('#w-grid'), q = $('#w-q'), chipsEl = $('#w-chips'), countEl = $('#w-count');
      let cat = 'all';

      chipsEl.innerHTML = `<button type="button" class="chip" data-cat="all" aria-pressed="true">الكل</button>` +
        Object.entries(Logic.CATS).map(([k, c]) => `<button type="button" class="chip" data-cat="${k}" aria-pressed="false">${c.i} ${esc(c.n)}</button>`).join('');

      function render() {
        const list = Logic.searchWaste(q.value, cat);
        countEl.textContent = list.length ? `عدد النتائج: ${list.length}` : '';
        if (!list.length) {
          grid.innerHTML = `<div class="card empty" style="grid-column:1/-1"><div class="empty-ic" aria-hidden="true">🔎</div><p>لم نجد «${esc(q.value)}». جرّب كلمة أخرى مثل «بلاستيك» أو «بطارية».</p></div>`;
          return;
        }
        grid.innerHTML = list.map((w) => {
          const c = Logic.CATS[w.cat];
          return `<article class="waste-card" style="--cat:${c.hex}">
            <h3><span class="em" aria-hidden="true">${w.emoji}</span>${esc(w.name)}</h3>
            <span class="bin">${c.i} ${esc(c.bin)}</span>
            <dl>
              <dt>طريقة التجهيز</dt><dd>${esc(w.how)}</dd>
              <dt>♻️ بدل الرمي</dt><dd>${esc(w.reuse)}</dd>
            </dl>
          </article>`;
        }).join('');
      }
      let timer;
      q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(render, 120); });
      chipsEl.addEventListener('click', (e) => {
        const b = e.target.closest('.chip'); if (!b) return;
        cat = b.dataset.cat;
        $$('.chip', chipsEl).forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
        render();
      });
      render();

      /* تحدي الفرز */
      let cur = null, score = 0, total = 0, answered = false;
      const qItem = $('#q-item'), qOpts = $('#q-opts'), qFb = $('#q-feedback');
      function newQ() {
        answered = false; qFb.textContent = ''; qFb.className = 'quiz-fb';
        cur = Logic.WASTE[Math.floor(Math.random() * Logic.WASTE.length)];
        const keys = Object.keys(Logic.CATS).filter((k) => k !== cur.cat).sort(() => Math.random() - 0.5).slice(0, 3);
        const opts = [cur.cat, ...keys].sort(() => Math.random() - 0.5);
        qItem.textContent = `${cur.emoji} أين تضع: ${cur.name}؟`;
        qOpts.innerHTML = opts.map((k) => `<button type="button" class="btn" data-k="${k}">${Logic.CATS[k].i} ${esc(Logic.CATS[k].n)}</button>`).join('');
      }
      qOpts.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b || answered) return;
        answered = true; total++;
        const right = b.dataset.k === cur.cat;
        if (right) score++;
        $$('button', qOpts).forEach((x) => { if (x.dataset.k === cur.cat) x.dataset.state = 'right'; else if (x === b) x.dataset.state = 'wrong'; });
        qFb.className = 'quiz-fb ' + (right ? 'ok' : 'no');
        qFb.textContent = right ? '✔ إجابة صحيحة! أحسنت.' : `✘ الإجابة الصحيحة: ${Logic.CATS[cur.cat].n}. ${cur.how}`;
        $('#q-score').textContent = `النتيجة: ${score} / ${total}`;
      });
      $('#q-next').addEventListener('click', newQ);
      newQ();
    })();

    /* ===================== مواعيد الدواء ===================== */
    const Meds = (() => {
      const PK = (b, pid) => (pid === 'main' ? b : b + ':' + pid);
      let profiles = store.get('profiles', [{ id: 'main', name: '' }]);
      if (!profiles.some((p) => p.id === 'main')) profiles.unshift({ id: 'main', name: '' });
      let cur = store.get('curProfile', 'main');
      if (!profiles.some((p) => p.id === cur)) cur = 'main';
      const loadP = (pid) => ({ meds: store.get(PK('meds', pid), []).map(m=>({...m,repeat:m.repeat||'daily',days:m.days||[],every:m.every||2,stock:m.stock??null,start:m.start||null,end:m.end||null,image:m.image||''})), log: store.get(PK('log', pid), {}) });
      let { meds, log } = loadP(cur);
      let alerts = store.get("alerts-v2", {});
      let lastRenderMinute=-1,lastRenderDay="";
      const saveAlerts=()=>store.set("alerts-v2",alerts);
      const pname = (pid) => { const p = profiles.find((x) => x.id === pid); return p && p.name ? p.name : T('أنا'); };
      let editing = null;
      let formTimes = [];
      let audioCtx = null;

      const FOOD = { any: 'في أي وقت', before: 'قبل الأكل', with: 'مع الأكل', after: 'بعد الأكل', water: 'مع شرب الماء' };
      const food = (k) => T(FOOD[k] || '');
      const dateKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
      const nowMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
      const fmt = (t) => { const [h, m] = t.split(':').map(Number); const h12 = h % 12 || 12; return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? T('ص') : T('م')}`; };
      const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const save = () => { store.set(PK('meds', cur), meds); store.set(PK('log', cur), log); };
      const validImg = (src) => typeof src === 'string' && src.length<=400000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(src);
      const imgHTML = (src, alt, cls='') => validImg(src) ? `<img src="${esc(src)}" alt="${esc(alt)}" class="${cls}">` : '';
      function imageLabel(name){ return T('صورة الدواء {n}',{n:name||''}).trim(); }
      function human(min) {
        if (min < 1) return T('الآن');
        if (lang !== 'ar') { const hh = Math.floor(min / 60), mm = min % 60; return [hh && hh + ' h', mm && mm + ' min'].filter(Boolean).join(' '); }
        const h = Math.floor(min / 60), m = min % 60, p = []; /*ar*/
        if (h) p.push(h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : h <= 10 ? `${h} ساعات` : `${h} ساعة`); /*ar*/
        if (m) p.push(m === 1 ? 'دقيقة' : m === 2 ? 'دقيقتين' : m <= 10 ? `${m} دقائق` : `${m} دقيقة`); /*ar*/
        return p.join(' و'); /*ar*/
      }

      function activeOn(m, date) {
        const ds = dateKey(date);
        if (m.start && ds < m.start) return false;
        if (m.end && ds > m.end) return false;
        if (m.repeat === 'weekdays') return (m.days || []).includes(date.getDay());
        if (m.repeat === 'interval') {
          const s = new Date((m.start || ds) + 'T00:00:00'), t = new Date(ds + 'T00:00:00');
          return Math.round((t - s) / 86400000) % Math.max(1, m.every || 1) === 0;
        }
        return true;
      }
      function doses(date = new Date(), M = meds, pid = cur) {
        const l = [];
        M.filter((m) => activeOn(m, date)).forEach((m) => m.times.forEach((t) => l.push({ key: m.id + '|' + t, med: m, time: t, pid })));
        return l.sort((a, b) => toMin(a.time) - toMin(b.time));
      }
      function statusOf(d, dk, L = log) {
        const s = (L[dk] || {})[d.key];
        if (s) return s;
        if (dk < dateKey()) return 'missed';
        const diff = nowMin() - toMin(d.time);
        if (diff < 0) return 'upcoming';
        return diff <= 30 ? 'due' : 'late';
      }
      function applyMark(M, L, key, val) {
        const dk = dateKey();
        L[dk] = L[dk] || {};
        const prev = L[dk][key], mm = M.find((x) => x.id === key.split('|')[0]);
        if (mm && typeof mm.stock === 'number') {
          if (val === 'taken' && prev !== 'taken') mm.stock = Math.max(0, mm.stock - 1);
          else if (prev === 'taken' && val !== 'taken') mm.stock += 1;
        }
        if (val) L[dk][key] = val; else delete L[dk][key];
      }
      function mark(key, val, pid = cur) {
        if (pid === cur) { applyMark(meds, log, key, val); save(); render(); return; }
        const d = loadP(pid);
        applyMark(d.meds, d.log, key, val);
        store.set(PK('meds', pid), d.meds); store.set(PK('log', pid), d.log);
      }

      /* ---- تنبيهات ---- */
      // One audio engine for all reminders: no overlapping oscillators or speech.
      const ringing = new Map();
      let master = null, cycleTimer = null, voiceTimer = null, endTimer = null, ownVoice = null;
      let nodes = new Set(), cursor = 0, playing = false;
      const audioStatus = (msg) => { $('#audio-status').textContent = msg; };
      const volume = () => Math.max(0, Math.min(1, Number(prefs.volume) / 100 || 0));
      async function unlockAudio() {
        try {
          const Audio = window.AudioContext || window.webkitAudioContext;
          if (!Audio) throw new Error('unsupported');
          if (!audioCtx || audioCtx.state === 'closed') {
            audioCtx = new Audio();
            master = audioCtx.createGain(); master.gain.value = volume();
            const compressor = audioCtx.createDynamicsCompressor();
            compressor.threshold.value = -12; compressor.ratio.value = 3;
            master.connect(compressor); compressor.connect(audioCtx.destination);
            audioCtx.addEventListener('statechange', () => { if (audioCtx.state === 'running' && ringing.size) playCycle(); });
          }
          if (audioCtx.state !== 'running') await audioCtx.resume();
          if (audioCtx.state === 'running') {
            audioStatus('✔ الصوت جاهز. تأكد من رفع صوت الوسائط في جهازك.');
            if (ringing.size) playCycle();
            return true;
          }
        } catch (_) { audioStatus('الصوت غير متاح. تحقق من إعدادات المتصفح والجهاز.'); }
        return false;
      }
      // Browsers normally require a user gesture before scheduled audio can play.
      function onGesture() {
        if ((prefs.sound || prefs.voice) && (!audioCtx || audioCtx.state !== 'running')) unlockAudio();
      }
      document.addEventListener('pointerdown', onGesture, {passive:true});
      document.addEventListener('keydown', onGesture);
      const patterns = {
        alarm: {type:'triangle', notes:[[0,740,.24],[.32,988,.24],[.64,1175,.38],[1.25,740,.24],[1.57,988,.24],[1.89,1175,.38]], length:2.5},
        chime: {type:'sine', notes:[[0,660,.65],[.48,880,.65],[.96,1047,.8]], length:2},
        classic: {type:'triangle', notes:[[0,880,.30],[.39,880,.30],[.78,880,.30],[1.45,1047,.3],[1.84,1047,.3]], length:2.35}
      };
      function tone() {
        if (!prefs.sound || !audioCtx || audioCtx.state !== 'running') return 0;
        const pattern = patterns[prefs.tone] || patterns.alarm;
        const start = audioCtx.currentTime + .04;
        master.gain.setTargetAtTime(volume(), audioCtx.currentTime, .025);
        for (const [offset, hz, duration] of pattern.notes) {
          const o = audioCtx.createOscillator(), g = audioCtx.createGain();
          const at = start + offset;
          o.type = pattern.type; o.frequency.value = hz;
          g.gain.setValueAtTime(0.0001, at);
          g.gain.exponentialRampToValueAtTime(.70, at + .025);
          g.gain.setValueAtTime(.70, at + Math.min(.10, duration / 2));
          g.gain.exponentialRampToValueAtTime(.0001, at + duration);
          o.connect(g); g.connect(master); nodes.add(o);
          o.onended = () => { nodes.delete(o); o.disconnect(); g.disconnect(); };
          o.start(at); o.stop(at + duration + .02);
        }
        return pattern.length * 1000;
      }
      function stopVoice() {
        if (ownVoice && window.speechSynthesis) { ownVoice = null; window.speechSynthesis.cancel(); }
      }
      function stopSound() {
        clearTimeout(cycleTimer); clearTimeout(voiceTimer); clearTimeout(endTimer); cycleTimer = voiceTimer = endTimer = null;
        for (const node of nodes) { try { node.stop(); } catch (_) {} }
        nodes.clear(); stopVoice(); playing = false;
      }
      function refreshRinging() {
        const now = Date.now();
        for (const [id, r] of ringing) if (r.until <= now) { ringing.delete(id); if (id === 'test-x') document.getElementById('al-test-x')?.remove(); }
        $('#n-stop').disabled = !ringing.size;
        if (!ringing.size) { stopSound(); return; }
        clearTimeout(endTimer);
        endTimer = setTimeout(refreshRinging, Math.max(0, Math.min(...[...ringing.values()].map(r=>r.until))-now)+10);
      }
      function playCycle() {
        if (playing) return;
        refreshRinging();
        if (!ringing.size || (!prefs.sound && !prefs.voice)) return;
        if (prefs.sound && (!audioCtx || audioCtx.state !== 'running')) {
          audioStatus('اضغط على الصفحة أو زر تجربة التنبيه للسماح بتشغيل الصوت.'); return;
        }
        playing = true;
        const delay = tone();
        const entries = [...ringing.entries()]; const [id, r] = entries[cursor++ % entries.length];
        // Speak after the chime, never over the chime. Repeat only after speech ends.
        const next = () => { clearTimeout(cycleTimer); cycleTimer = setTimeout(() => { playing = false; playCycle(); }, 1100); };
        voiceTimer = setTimeout(() => {
          if (!ringing.has(id) || !prefs.voice || !('speechSynthesis' in window)) { next(); return; }
          try {
            const voices = speechSynthesis.getVoices();
            const arabic = voices.filter(v => v.lang.toLowerCase().startsWith(lang));
            const voice = arabic.find(v => /^ar[-_]EG$/i.test(v.lang)) || arabic.find(v=>v.localService) || arabic[0];
            if (voices.length && !voice) { audioStatus('نغمة المنبه جاهزة؛ لا يوجد صوت عربي للنطق على هذا الجهاز.'); next(); return; }
            const u = new SpeechSynthesisUtterance(r.msg); u.lang = voice ? voice.lang : SPEECH[lang];
            if (voice) u.voice = voice;
            u.rate = .88; u.pitch = 1; u.volume = volume();
            ownVoice = u;
            const done = () => { if (ownVoice !== u) return; ownVoice = null; next(); };
            u.onend = done; u.onerror = done;
            speechSynthesis.speak(u);
            cycleTimer = setTimeout(() => { if (ownVoice === u) stopVoice(); next(); }, 12000);
          } catch (_) { next(); }
        }, delay + 100);
      }
      function beginSound(id, msg, real) {
        if (!prefs.sound && !prefs.voice) return;
        ringing.set(id, {msg, until: Date.now() + (real ? Math.max(15, Math.min(60, +prefs.duration || 30)) : 12)*1000});
        refreshRinging(); playCycle();
      }
      function silence(id) {
        if (id) ringing.delete(id); else ringing.clear();
        stopSound(); refreshRinging(); if (ringing.size) playCycle();
      }
      $('#n-stop').addEventListener('click', () => { silence(); const test = document.getElementById('al-test-x'); if (test) test.remove(); });
      $('#t-volume').addEventListener('input', () => { if (master && audioCtx) master.gain.setTargetAtTime(prefs.sound ? volume() : 0, audioCtx.currentTime,.03); });
      for (const key of ['t-sound','t-voice','t-tone']) $('#'+key).addEventListener('change', () => { stopSound(); playCycle(); });

      function showAlert(d, id, real) {
        const box = $('#global-alerts');
        let el = document.getElementById('al-' + id);
        if (!el) {
          el = document.createElement('div');
          el.id = 'al-' + id;
          el.className = 'g-alert';
          el.dataset.pid=d.pid||'main';el.dataset.key=d.key;el.setAttribute('role', 'alert');
          el.innerHTML = `
            <h2>${esc(d.med.kind || '💊')} ${esc(T('حان موعد دوائك'))}</h2>
            <div class="alert-main">${imgHTML(d.med.image, imageLabel(d.med.name), 'alert-thumb')}<div><p><strong>${esc(d.med.name)}</strong>${profiles.length>1&&real?' — '+esc(pname(d.pid)):''}${d.med.dose ? ' — ' + esc(d.med.dose) : ''} (${esc(food(d.med.food))})</p></div></div>
            <div class="row">
              <button type="button" class="btn btn-ok btn-lg" data-a="take">${esc(T("✔ تناولته"))}</button>
              <button type="button" class="btn" data-a="snooze">${esc(T("⏰ ذكّرني بعد {n} دقائق",{n:prefs.snooze}))}</button>
              <button type="button" class="btn btn-outline" data-a="mute">${esc(T("🔇 إيقاف الرنين"))}</button>
              <button type="button" class="btn btn-outline" data-a="skip">${esc(T("تخطي"))}</button>
            </div>`;
          el.addEventListener('click', (e) => {
            const b = e.target.closest('button'); if (!b) return;
            const a = b.dataset.a;
            silence(id);
            if (a === 'mute') { if (!real) el.remove(); return; }
            if (real) {
              if (a === 'take') mark(d.key, 'taken', d.pid);
              else if (a === 'skip') mark(d.key, 'skipped', d.pid);
              else if (alerts[id]) { alerts[id].next = Date.now() + prefs.snooze * 60000; alerts[id].snoozed = true; saveAlerts(); }
            }
            el.remove();
          });
          box.appendChild(el);
        }
      }
      function fireAlert(d, id, real = true) {
        showAlert(d, id, real);
        const msg = T('حان موعد الدواء')+' '+d.med.name+(profiles.length>1&&real?' — '+pname(d.pid):'')+(d.med.dose?' — '+d.med.dose:'');
        beginSound(id, msg, real);
        if (prefs.vibrate && navigator.vibrate) navigator.vibrate([300,150,300,150,300]);
        try {
          if (real && 'Notification' in window && Notification.permission === 'granted') {
            const options = { body: msg, tag: id, lang, dir: dirOf(lang), requireInteraction: true };
            if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(reg => reg.showNotification(T('حان موعد الدواء'), options)).catch(()=>{});
            else new Notification(T('حان موعد الدواء'), options);
          }
        } catch (e) { /* الإشعارات غير متاحة */ }
      }
      const alertId=(dk,d)=>dk+'|'+d.pid+'|'+d.key;
      for(const [k,val] of Object.entries(alerts)){if(/^\d{4}-\d{2}-\d{2}[^|]/.test(k)){alerts[k.slice(0,10)+'|main|'+k.slice(10)]=val;delete alerts[k];}} saveAlerts();
      function syncAlerts(){ $$('.g-alert').forEach(el=>{if(el.id.startsWith('al-test'))return;const pid=el.dataset.pid,k=el.dataset.key, data=pid===cur?{meds,log}:loadP(pid);if(!profiles.some(p=>p.id===pid)||(data.log[dateKey()]||{})[k]||!doses(new Date(),data.meds,pid).some(d=>d.key===k)||el.id!=='al-'+alertId(dateKey(),{pid,key:k})){silence(el.id.slice(3));el.remove();}}); }
      function tick(){const dk=dateKey(),now=Date.now(),nm=nowMin();for(const p of profiles){const data=p.id===cur?{meds,log}:loadP(p.id);for(const d of doses(new Date(),data.meds,p.id)){const id=alertId(dk,d),st=statusOf(d,dk,data.log),age=nm-toMin(d.time);if((st==='due'||st==='late')&&(age<=90||alerts[id]?.snoozed)){const a=alerts[id]||(alerts[id]={n:0,next:0});if((a.n<prefs.maxAlerts||a.snoozed)&&now>=a.next){a.n++;a.snoozed=false;a.next=now+prefs.repeat*60000;saveAlerts();fireAlert(d,id);}}}}if(lastRenderDay!==dk||lastRenderMinute!==nm){if(!document.activeElement?.closest('#doses,#next-card')){lastRenderDay=dk;lastRenderMinute=nm;renderNext();renderToday();renderBars();renderStock();}}renderClock();syncAlerts();}
      /* ---- العرض ---- */
      function renderClock() {
        const n = new Date(); $('#med-clock').textContent = n.toLocaleTimeString(LOCALES[lang],{hour:'2-digit',minute:'2-digit',second:'2-digit'});
        const pending = doses().filter(d=>!(log[dateKey()]||{})[d.key]);
        let candidates = pending.map(d=>{const [h,m]=d.time.split(':').map(Number);const dt=new Date(n);dt.setHours(h,m,0,0);return {d,dt};}).filter(x=>x.dt>=n);
        if(!candidates.length&&meds.length){for(let i=1;i<=366&&!candidates.length;i++){const day=new Date(n);day.setDate(day.getDate()+i);candidates=doses(day).map(d=>{const [h,m]=d.time.split(':').map(Number);const dt=new Date(day);dt.setHours(h,m,0,0);return {d,dt};});}}
        candidates.sort((a,b)=>a.dt-b.dt); const x=candidates[0];
        if (!x) { $('#med-countdown').textContent='--:--:--'; $('#med-count-label').textContent=T('لا توجد مواعيد'); return; }
        const sec=Math.max(0,Math.ceil((x.dt-n)/1000)); $('#med-countdown').textContent=[Math.floor(sec/3600),Math.floor(sec%3600/60),sec%60].map(v=>String(v).padStart(2,'0')).join(':');
        $('#med-count-label').textContent=x.d.med.name+' • '+fmt(x.d.time)+(dateKey(x.dt)!==dateKey(n)?' ('+x.dt.toLocaleDateString(LOCALES[lang])+')':'');
      }
      function renderNext() {
        const card = $('#next-card'), dk = dateKey();
        const all = doses();
        if (!all.length) {
          card.className = 'card next-card';if(meds.length){card.innerHTML='<h2>'+esc(T('لا توجد جرعات مجدولة اليوم.'))+'</h2>';return;}
          card.innerHTML = `<span class="ico" aria-hidden="true">💊</span><div><h2>${T("لا توجد أدوية بعد")}</h2><p>${T("أضف دواءك الأول من النموذج، أو جرّب بيانات تجريبية.")}</p></div><button type="button" class="btn btn-primary" id="load-sample">${T("تحميل أمثلة تجريبية")}</button>`;
          return;
        }
        const pending = all.filter((d) => !(log[dk] || {})[d.key]);
        if (!pending.length) {
          card.className = 'card next-card done';
          card.innerHTML = `<span class="ico" aria-hidden="true">🎉</span><div><h2>${T("أحسنت! أنهيت جرعات اليوم")}</h2><p>${T("استمر على هذا الالتزام.")}</p></div>`;
          return;
        }
        const n = pending.find(d=>toMin(d.time)>=nowMin()) || pending[pending.length-1], st = statusOf(n, dk), diff = toMin(n.time) - nowMin();
        const due = st === 'due' || st === 'late';
        card.className = 'card next-card' + (due ? ' due' : '');
        card.innerHTML = `<span class="ico" aria-hidden="true">${due ? '⏰' : esc(n.med.kind || '💊')}</span>
          ${imgHTML(n.med.image,imageLabel(n.med.name),'next-thumb')}<div><h2>${due ? T('حان موعد:') : T('الجرعة القادمة:')} ${esc(n.med.name)}</h2>
          <p>${fmt(n.time)} — ${due ? (st === 'late' ? T('متأخرة {t}', { t: human(-diff) }) : T('الآن')) : T('بعد {t}', { t: human(diff) })}${n.med.dose ? ' • ' + esc(n.med.dose) : ''}</p></div>
          ${due ? `<button type="button" class="btn btn-ok btn-lg" data-act="taken" data-key="${esc(n.key)}">${T("✔ تناولته")}</button>` : ''}`;
      }

      function renderToday() {
        const dk = dateKey(), list = doses(), ul = $('#doses');
        $('#today-date').textContent = new Date().toLocaleDateString(LOCALES[lang], { weekday: 'long', day: 'numeric', month: 'long' });
        const taken = list.filter((d) => (log[dk] || {})[d.key] === 'taken').length;
        const pct = list.length ? Math.round((taken / list.length) * 100) : 0;
        $('#prog').setAttribute('aria-valuenow', pct);
        $('#prog-fill').style.width = pct + '%';
        $('#prog-label').textContent = list.length ? T('تناولت {a} من {b} جرعات اليوم ({p}%)', { a: taken, b: list.length, p: pct }) : T('لا توجد جرعات مجدولة اليوم.');
        if (!list.length) { ul.innerHTML = ('<li class="empty">' + T('أضف دواءً ليظهر جدول اليوم هنا.') + '</li>'); return; }
        ul.innerHTML = list.map((d) => {
          const st = statusOf(d, dk);
          const B = {
            taken: ('<span class="badge ok">' + T('✔ تم التناول') + '</span>'),
            skipped: ('<span class="badge">' + T('⏭ تم التخطي') + '</span>'),
            upcoming: ('<span class="badge">' + T('🕒 قادمة') + '</span>'),
            due: ('<span class="badge warn">' + T('⏰ حان الموعد') + '</span>'),
            late: ('<span class="badge bad">' + T('⚠ متأخرة') + '</span>'),
          }[st];
          const acts = (st === 'taken' || st === 'skipped')
            ? `<button type="button" class="btn btn-sm btn-outline" data-act="undo" data-key="${esc(d.key)}">${T("↩ تراجع")}</button>`
            : `<button type="button" class="btn btn-ok" data-act="taken" data-key="${esc(d.key)}">${T("✔ تناولته")}</button><button type="button" class="btn btn-sm btn-outline" data-act="skipped" data-key="${esc(d.key)}">${T("تخطي")}</button>`;
          return `<li class="dose ${st}">
            <div class="t">${fmt(d.time)}</div>
            ${imgHTML(d.med.image,imageLabel(d.med.name),'dose-thumb')}<div class="dose-main"><div class="n">${esc(d.med.kind || '💊')} ${esc(d.med.name)}</div><div class="d">${esc(d.med.dose || '')}${d.med.dose ? ' • ' : ''}${esc(food(d.med.food))}</div>${d.med.notes ? `<div class="d">📝 ${esc(d.med.notes)}</div>` : ''}</div>
            <div class="act">${B}${acts}</div></li>`;
        }).join('');
      }

      function renderBars() {
        const el = $('#bars'), note = $('#bars-note');
        if (!meds.length) { el.innerHTML = ''; note.textContent = T('ستظهر الإحصاءات بعد إضافة أدويتك.'); el.setAttribute('aria-label', T('لا توجد بيانات')); return; }
        const days = [];
        for (let i = 6; i >= 0; i--) {
          const d = new Date(); d.setDate(d.getDate() - i);
          const l = log[dateKey(d)] || {}, ds = doses(d);
          const taken = ds.filter((x) => l[x.key] === 'taken').length;
          days.push({ day: d.toLocaleDateString(LOCALES[lang], { weekday: 'short' }), pct: ds.length ? Math.round((taken / ds.length) * 100) : null });
        }
        const lbl = (d) => (d.pct === null ? '–' : d.pct + '%');
        el.innerHTML = days.map((d) => `<div class="bar-col"><span class="bar-pct">${lbl(d)}</span><div class="bar-body ${d.pct ? '' : 'zero'}" style="height:${Math.max(d.pct || 0, 2) * 0.8}%"></div><span class="bar-day">${esc(d.day)}</span></div>`).join('');
        el.setAttribute('aria-label', T('نسبة الالتزام:') + ' ' + days.map((d) => `${d.day} ${lbl(d)}`).join(lang === 'ar' ? '\u060c ' : ', '));
        const vals = days.filter((d) => d.pct !== null);
        const avg = vals.length ? Math.round(vals.reduce((s, d) => s + d.pct, 0) / vals.length) : 0;
        note.textContent = T('متوسط التزامك الأسبوعي نحو {a}%. الحساب تقريبي ويعتمد على جدول أدويتك الحالي.', { a: avg });
      }

      function renderList() {
        const ul = $('#med-list');
        if (!meds.length) { ul.innerHTML = ('<li class="empty">' + T('لم تضف أي دواء بعد.') + '</li>'); return; }
        ul.innerHTML = meds.map((m) => `<li class="med-item">
          ${imgHTML(m.image,imageLabel(m.name),'med-thumb')}<div class="med-copy"><h3>${esc(m.kind || '💊')} ${esc(m.name)}</h3>
          <div class="meta">${esc(m.dose || T('بدون جرعة محددة'))} • ${esc(food(m.food))}${m.notes ? ' • ' + esc(m.notes) : ''}${typeof m.stock === 'number' ? ' • ' + esc(T('📦 متبقي {s}', { s: m.stock })) : ''}</div>
          <div class="meta">🗓 ${esc(schedText(m))}${m.end && m.end < dateKey() ? ' • 🏁 ' + esc(T('انتهى العلاج')) : ''}</div>
          <div class="times">${m.times.map((t) => `<span>${fmt(t)}</span>`).join('')}</div>
          <div class="row wrap-row"><button type="button" class="btn btn-sm" data-edit="${esc(m.id)}">${T("✎ تعديل")}</button><button type="button" class="btn btn-sm btn-danger" data-del="${esc(m.id)}">${T("🗑 حذف")}</button></div></div>
        </li>`).join('');
      }

      const wd = (i) => new Date(2024, 0, 7 + i).toLocaleDateString(LOCALES[lang], { weekday: 'short' });
      const fdate = (s) => new Date(s + 'T00:00:00').toLocaleDateString(LOCALES[lang], { day: 'numeric', month: 'short', year: 'numeric' });
      function schedText(m) {
        const sep = lang === 'ar' ? '\u060c ' : ', ';
        let s = m.repeat === 'weekdays' ? (m.days || []).map(wd).join(sep) : m.repeat === 'interval' ? (m.every === 2 ? T('كل يومين') : T('كل {n} يوم', { n: m.every || 2 })) : T('كل يوم');
        if (m.end) s += ' • ' + T('حتى {d}', { d: fdate(m.end) });
        return s;
      }
      const daysLeft=m=>{let stock=m.stock;for(let i=0;i<8;i++){const d=new Date();d.setDate(d.getDate()+i);if(activeOn(m,d))stock-=m.times.length;if(stock<=0)return i;}return 8;};
      function renderStock() {
        const el = $('#stock-warn'), today = dateKey();
        const live = meds.filter((m) => !(m.end && m.end < today));
        const lines = live.filter((m) => typeof m.stock === 'number' && daysLeft(m) <= 7)
          .map((m) => `⚠ ${m.name}: ` + (m.stock > 0 ? T('المتبقي: {s} (يكفي لنحو {d} من الأيام)', { s: m.stock, d: daysLeft(m) }) : T('انتهت الكمية، حان وقت إعادة الشراء')));
        const act = doses(), close = [];
        for (let i = 0; i < act.length; i++) {
          for (let k = i + 1; k < act.length; k++) {
            const a = act[i], b = act[k], g = Math.abs(toMin(a.time) - toMin(b.time));
            if (a.med.id !== b.med.id && g > 0 && g < 30 && close.length < 3) close.push(T('⏱ {a} و{b}: موعدان متقاربان ({x} / {y})', { a: a.med.name, b: b.med.name, x: fmt(a.time), y: fmt(b.time) }));
          }
        }
        if (close.length) close.push(T('للتذكير فقط وليس نصيحة طبية. اسأل الطبيب أو الصيدلي عن أي تداخل بين الأدوية.'));
        const all = lines.concat(close);
        el.hidden = !all.length;
        el.innerHTML = all.map((t) => `<p>${esc(t)}</p>`).join('');
      }
      function render() { renderNext(); renderToday(); renderBars(); renderList(); renderStock(); renderClock(); syncAlerts(); }

      /* ---- النموذج ---- */
      const f = { name: $('#m-name'), dose: $('#m-dose'), kind: $('#m-kind'), time: $('#m-time'), food: $('#m-food'), notes: $('#m-notes'), stock: $('#m-stock'), repeat: $('#m-repeat'), every: $('#m-every'), start: $('#m-start'), end: $('#m-end'), photo:$('#m-photo'),photoPreview:$('#m-photo-preview'),photoImg:$('#m-photo-img'),photoRemove:$('#m-photo-remove'),err: $('#m-err') };
      let formImage = '', photoToken = 0, photoBusy = false;
      const photoStatus = $('#m-photo-status');
      const setPhotoBusy = busy => { photoBusy = busy; $('#m-submit').disabled = busy; };
      function renderFormImage(){
        const ok = validImg(formImage);
        f.photoPreview.hidden = !ok;
        if (ok) f.photoImg.src = formImage; else f.photoImg.removeAttribute('src');
      }
      function clearFormImage(clearInput = true){ photoToken++; setPhotoBusy(false); formImage = ''; renderFormImage(); photoStatus.textContent = ''; if (clearInput) {f.photo.value = ''; $('#m-native-camera').value='';} }
      function encodePhoto(img, w, h){
        if (!w || !h) throw new Error('image');
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, 1000 / Math.max(w,h));
        canvas.width = Math.max(1,Math.round(w*scale)); canvas.height = Math.max(1,Math.round(h*scale));
        const ctx = canvas.getContext('2d'); ctx.fillStyle='#fff'; ctx.fillRect(0,0,canvas.width,canvas.height); ctx.drawImage(img,0,0,canvas.width,canvas.height);
        let data = canvas.toDataURL('image/jpeg',.82);
        if (data.length>300000) data=canvas.toDataURL('image/jpeg',.65);
        if (data.length>400000) {const small=document.createElement('canvas');small.width=Math.max(1,Math.round(canvas.width*.65));small.height=Math.max(1,Math.round(canvas.height*.65));small.getContext('2d').drawImage(canvas,0,0,small.width,small.height);data=small.toDataURL('image/jpeg',.72);}
        if (!validImg(data) || data.length>400000) throw new Error('size');
        return data;
      }
      async function fileToDataUrl(file){
        const url = URL.createObjectURL(file);
        try {const img = await new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=url;});return encodePhoto(img,img.naturalWidth,img.naturalHeight);}
        finally {URL.revokeObjectURL(url);}
      }
      async function choosePhoto(input){
        const file=input.files?.[0]; if(!file)return;
        const token=++photoToken; setPhotoBusy(false);
        if ((file.type && !file.type.startsWith('image/')) || file.size>20*1024*1024){photoStatus.textContent='اختر صورة صالحة أصغر من 20 ميجابايت.';input.value='';return;}
        setPhotoBusy(true); photoStatus.textContent='جاري تجهيز الصورة…';
        try {const data=await fileToDataUrl(file);if(token!==photoToken)return;formImage=data;renderFormImage();photoStatus.textContent='الصورة جاهزة. احفظ الدواء لتثبيتها.';}
        catch(_){if(token===photoToken)photoStatus.textContent='تعذّر قراءة الصورة. جرّب صورة JPEG أو PNG.';}
        finally{if(token===photoToken){setPhotoBusy(false);input.value='';}}
      }
      const camDlg=$('#med-camera-dialog'), camVideo=$('#m-camera-video'), camStatus=$('#m-camera-status'), camShot=$('#m-camera-shot');
      let medStream=null, camToken=0;
      function stopMedCamera(){camToken++;if(medStream)medStream.getTracks().forEach(t=>t.stop());medStream=null;camVideo.srcObject=null;camShot.disabled=true;}
      function closeMedCamera(){stopMedCamera();if(camDlg.open)camDlg.close();}
      $('#m-camera-open').addEventListener('click',async()=>{
        camDlg.showModal();camStatus.textContent='اسمح باستخدام الكاميرا. يمكنك اختيار كاميرا الهاتف بدلًا من ذلك.';
        const token=++camToken;
        try{if(!navigator.mediaDevices?.getUserMedia)throw new Error('unavailable');const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:960}},audio:false});if(token!==camToken||!camDlg.open){s.getTracks().forEach(t=>t.stop());return;}medStream=s;camVideo.srcObject=s;await camVideo.play();if(token!==camToken)return;camShot.disabled=!camVideo.videoWidth;camStatus.textContent='الكاميرا جاهزة. اضغط التقاط الصورة.';}
        catch(_){if(token===camToken){stopMedCamera();camStatus.textContent='تعذّر تشغيل الكاميرا. تحقق من الإذن أو استخدم كاميرا الهاتف أو اختيار صورة.';}}
      });
      camVideo.addEventListener('loadedmetadata',()=>{if(medStream && camDlg.open)camShot.disabled=false;});
      $('#m-camera-close').addEventListener('click',closeMedCamera);
      camDlg.addEventListener('close',stopMedCamera);camDlg.addEventListener('cancel',stopMedCamera);
      $('#m-camera-fallback').addEventListener('click',()=>{closeMedCamera();$('#m-native-camera').click();});
      camShot.addEventListener('click',()=>{try{const data=encodePhoto(camVideo,camVideo.videoWidth,camVideo.videoHeight);photoToken++;setPhotoBusy(false);formImage=data;renderFormImage();closeMedCamera();photoStatus.textContent='تم التقاط الصورة. احفظ الدواء لتثبيتها.';$('#m-camera-open').focus();}catch(_){camStatus.textContent='تعذّر التقاط الصورة. حاول مرة أخرى.';}});
      window.addEventListener('hashchange',closeMedCamera);window.addEventListener('pagehide',closeMedCamera);document.addEventListener('visibilitychange',()=>{if(document.hidden)closeMedCamera();});
      $('#med-add-jump').addEventListener('click',()=>{f.name.focus();f.name.scrollIntoView({block:'center'});});
      for(const [id,target] of [['med-today-jump','today-heading'],['med-alert-jump','alarm-heading']])$('#'+id).addEventListener('click',()=>{const el=$('#'+target);el.focus();el.scrollIntoView({block:'start'});});
      f.photo.addEventListener('change',()=>choosePhoto(f.photo));$('#m-native-camera').addEventListener('change',e=>choosePhoto(e.target));f.photoRemove.addEventListener('click',()=>clearFormImage());
      let formDays = [];
      function renderDays() {
        const order = lang === 'ar' ? [6, 0, 1, 2, 3, 4, 5] : [1, 2, 3, 4, 5, 6, 0];
        $('#m-days').innerHTML = order.map((i) => `<button type="button" class="chip" data-d="${i}" aria-pressed="${formDays.includes(i)}">${esc(wd(i))}</button>`).join('');
      }
      function syncRepeat() { const r = f.repeat.value; $('#m-every-box').hidden = r !== 'interval'; $('#m-days-box').hidden = r !== 'weekdays'; }
      f.repeat.addEventListener('change', syncRepeat);
      $('#m-days').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (!b) return; const d = +b.dataset.d; formDays = formDays.includes(d) ? formDays.filter((x) => x !== d) : [...formDays, d]; renderDays(); });
      /* ---- منتقي الوقت ---- */
      const tp = { h: 8, m: 0, pm: false };
      const pad2 = (n) => String(n).padStart(2, '0');
      const tpValue = () => `${pad2((tp.h % 12) + (tp.pm ? 12 : 0))}:${pad2(tp.m)}`;
      const TP_PRESETS = [['🌅', 'الصباح', '08:00'], ['☀️', 'الظهر', '14:00'], ['🌇', 'المساء', '20:00'], ['🌙', 'قبل النوم', '22:00']];
      function tpRender() {
        const h = $('#tp-h'), m = $('#tp-m');
        h.value = String(tp.h); m.value = pad2(tp.m);
        h.setAttribute('aria-valuenow', tp.h); m.setAttribute('aria-valuenow', tp.m);
        $('#tp-am').setAttribute('aria-pressed', String(!tp.pm));
        $('#tp-pm').setAttribute('aria-pressed', String(tp.pm));
      }
      function tpStep(part, dir, step) {
        if (part === 'h') tp.h = ((tp.h - 1 + dir + 12) % 12) + 1;
        else if (step === 5) tp.m = ((dir > 0 ? (Math.floor(tp.m / 5) + 1) * 5 : (Math.ceil(tp.m / 5) - 1) * 5) + 60) % 60;
        else tp.m = (tp.m + dir + 60) % 60;
        tpRender();
      }
      function tpDefault() {
        const n = new Date(); n.setMinutes(Math.ceil((n.getMinutes() + 1) / 5) * 5, 0, 0);
        tp.h = n.getHours() % 12 || 12; tp.m = n.getMinutes(); tp.pm = n.getHours() >= 12;
        tpRender();
      }
      function tpCommit(part) {
        const el = $(part === 'h' ? '#tp-h' : '#tp-m');
        const n = parseInt(el.value.replace(/[^0-9]/g, ''), 10);
        if (Number.isNaN(n)) { tpRender(); return; }
        if (part === 'h') {
          if (n >= 13 && n <= 23) { tp.h = n - 12; tp.pm = true; }
          else if (n === 0) { tp.h = 12; tp.pm = false; }
          else tp.h = Math.min(12, Math.max(1, n));
        } else tp.m = Math.min(59, Math.max(0, n));
        tpRender();
      }
      ['h', 'm'].forEach((part) => {
        $('#tp-' + part + '-up').addEventListener('click', () => tpStep(part, 1, 5));
        $('#tp-' + part + '-dn').addEventListener('click', () => tpStep(part, -1, 5));
        const inp = $('#tp-' + part);
        inp.addEventListener('focus', () => inp.select());
        inp.addEventListener('change', () => tpCommit(part));
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowUp') { e.preventDefault(); tpCommit(part); tpStep(part, 1, e.shiftKey ? 5 : 1); }
          else if (e.key === 'ArrowDown') { e.preventDefault(); tpCommit(part); tpStep(part, -1, e.shiftKey ? 5 : 1); }
          else if (e.key === 'Enter') { e.preventDefault(); tpCommit(part); addTime(); }
        });
      });
      $('#tp-am').addEventListener('click', () => { tp.pm = false; tpRender(); });
      $('#tp-pm').addEventListener('click', () => { tp.pm = true; tpRender(); });
      $('#tp-presets').addEventListener('click', (e) => {
        const b = e.target.closest('[data-t]'); if (!b) return;
        const v = b.dataset.t;
        if (formTimes.includes(v)) { formTimes = formTimes.filter((t) => t !== v); renderFormTimes(); }
        else addTime(v);
      });
      function renderFormTimes() {
        const ul = $('#m-times');
        ul.innerHTML = formTimes.map((t) => `<li>${fmt(t)}<button type="button" data-rm="${t}" aria-label="${esc(T('حذف الموعد {t}', { t: fmt(t) }))}">✕</button></li>`).join('');
        $('#tp-presets').innerHTML = TP_PRESETS.map(([ic, name, v]) => `<button type="button" class="chip" data-t="${v}" aria-pressed="${formTimes.includes(v)}"><span aria-hidden="true">${ic}</span> ${esc(T(name))} ${fmt(v)}</button>`).join('');
      }
      function addTime(v) {
        v = typeof v === 'string' ? v : tpValue();
        if (formTimes.includes(v)) { f.err.textContent = T('هذا الموعد مضاف بالفعل.'); return; }
        f.err.textContent = '';
        formTimes.push(v); formTimes.sort((a, b) => toMin(a) - toMin(b));
        renderFormTimes();
        announce(T('أُضيف الموعد {t}', { t: fmt(v) }));
      }
      function resetForm() {
        editing = null; formTimes = []; formDays = [];
        $('#med-form').reset(); clearFormImage(false); renderFormTimes(); tpDefault();
        f.start.value = dateKey(); renderDays(); syncRepeat();
        f.err.textContent = ''; f.name.removeAttribute('aria-invalid');
        $('#form-title').textContent = T('إضافة دواء'); $('#m-submit').textContent = T('حفظ الدواء'); $('#m-cancel').hidden = true;
      }
      $('#m-add-time').addEventListener('click', () => addTime());
            $('#m-times').addEventListener('click', (e) => { const b = e.target.closest('[data-rm]'); if (b) { formTimes = formTimes.filter((t) => t !== b.dataset.rm); renderFormTimes(); } });
      $('#m-cancel').addEventListener('click', resetForm);

      $('#med-form').addEventListener('submit', (e) => {
        e.preventDefault();if(photoBusy)return;
        const name = f.name.value.trim();
        if(name.length>120||f.dose.value.length>120||f.notes.value.length>1000||f.stock.value!==''&&(!Number.isInteger(+f.stock.value)||+f.stock.value<0||+f.stock.value>9999)||f.repeat.value==='interval'&&(!Number.isInteger(+f.every.value)||+f.every.value<2||+f.every.value>60)){f.err.textContent=T('تحقق من طول الحقول والأرقام.');return;}
        if (!name) { f.err.textContent = T('من فضلك اكتب اسم الدواء.'); f.name.setAttribute('aria-invalid', 'true'); f.name.focus(); return; }
        if (!formTimes.length) { f.err.textContent = T('أضف موعداً واحداً على الأقل.'); $('#m-add-time').focus(); return; }
        if (f.repeat.value === 'weekdays' && !formDays.length) { f.err.textContent = T('اختر يوماً واحداً على الأقل.'); return; }
        if (f.end.value && f.end.value < (f.start.value || dateKey())) { f.err.textContent = T('تاريخ الانتهاء قبل تاريخ البداية.'); f.end.focus(); return; }
        f.name.removeAttribute('aria-invalid'); f.err.textContent = '';
        const rec = { id: editing || uid(), name, dose: f.dose.value.trim(), kind: f.kind.value, times: [...formTimes], food: f.food.value, notes: f.notes.value.trim(), stock: f.stock.value === '' ? null : Math.max(0, parseInt(f.stock.value, 10) || 0), repeat: f.repeat.value, days: [...formDays].sort(), every: Math.max(2, parseInt(f.every.value, 10) || 2), start: f.start.value || dateKey(), end: f.end.value || null, image: validImg(formImage)?formImage:'' };
        const updated=editing?meds.map(m=>m.id===editing?rec:m):[...meds,rec];if(updated.length>100||!store.set(PK('meds',cur),updated)){f.err.textContent=T('تعذّر الحفظ');return;}meds=updated;save();render();
        toast(editing ? T('تم حفظ التعديلات') : T('تمت إضافة الدواء'));
        announce(editing ? T('تم حفظ التعديلات') : T('تمت إضافة الدواء {n}', { n: name }));
        resetForm();document.dispatchEvent(new Event('v9-med-saved'));
      });

      let lastRemoved=null;
      $('#v9-undo-med').addEventListener('click',()=>{if(!lastRemoved)return;const r=lastRemoved;if(cur!==r.profile){toast(T('اختر الشخص الأصلي لاستعادة الدواء'));return;}if(meds.length>=100||meds.some(x=>x.id===r.med.id)){toast(T('تعذّر الحفظ'));return;}const updated=[...meds];updated.splice(Math.min(r.index,updated.length),0,r.med);if(!store.set(PK('meds',cur),updated)){toast(T('تعذّر الحفظ'));return;}meds=updated;lastRemoved=null;$('#v9-undo-box').hidden=true;save();render();toast(T('تم استعادة الدواء'));});
      $('#med-list').addEventListener('click', (e) => {
        const ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]');
        if (ed) {
          const m = meds.find((x) => x.id === ed.dataset.edit); if (!m) return;
          editing = m.id; formTimes = [...m.times];clearFormImage();formImage=validImg(m.image)?m.image:'';renderFormImage();
          f.name.value = m.name; f.dose.value = m.dose || ''; f.kind.value = m.kind || '💊'; f.food.value = m.food || 'any'; f.notes.value = m.notes || ''; f.stock.value = typeof m.stock === 'number' ? m.stock : '';
          f.repeat.value = m.repeat || 'daily'; formDays = [...(m.days || [])]; f.every.value = m.every || 2; f.start.value = m.start || dateKey(); f.end.value = m.end || ''; renderDays(); syncRepeat();
          renderFormTimes();
          $('#form-title').textContent = T('تعديل: {n}', { n: m.name }); $('#m-submit').textContent = T('حفظ التعديلات'); $('#m-cancel').hidden = false;
          document.dispatchEvent(new Event('v9-med-edit'));
          $('#med-form').scrollIntoView({ block: 'center', behavior: root.getAttribute('data-motion') === 'reduced' ? 'auto' : 'smooth' });
          f.name.focus();
        }
        if (del) {
          const m = meds.find((x) => x.id === del.dataset.del);
          if (m && window.confirm(T('هل تريد حذف «{n}» نهائياً؟', { n: m.name }))) {
            lastRemoved={med:m,profile:cur,index:meds.indexOf(m)};meds = meds.filter((x) => x.id !== m.id); save(); render(); $('#v9-undo-box').hidden=false; toast(T('تم حذف الدواء')); announce(T('تم حذف الدواء'));
            if (editing === m.id) resetForm();
          }
        }
      });

      const onAct = (e) => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        const a = b.dataset.act;
        if (a === 'undo') mark(b.dataset.key, null); else mark(b.dataset.key, a);
        announce(a === 'taken' ? T('تم تسجيل الجرعة') : a === 'skipped' ? T('تم تخطي الجرعة') : T('تم التراجع'));
        if (a === 'taken') toast(T('✔ أحسنت! تم تسجيل الجرعة'));
      };
      $('#doses').addEventListener('click', onAct);
      $('#next-card').addEventListener('click', (e) => {
        if (e.target.closest('#load-sample')) { loadSample(); return; }
        onAct(e);
      });

      function loadSample() {
        const n = new Date(); n.setMinutes(n.getMinutes() + 2);
        const soon = `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`;
        if(meds.length){toast(T('احذف البيانات التجريبية يدويًا إن أردت. لن نستبدل أدويتك.'));return;}
        meds = [
          { id: uid(), name: T('فيتامين د'), dose: T('قرص واحد'), kind: '💊', times: ['09:00'], food: 'after', notes: '' },
          { id: uid(), name: T('دواء الضغط'), dose: T('قرص 5 ملجم'), kind: '💊', times: ['08:00', '20:00'], food: 'any', notes: T('في نفس الموعد يومياً') },
          { id: uid(), name: T('تجربة التنبيه'), dose: T('جرعة تجريبية'), kind: '💧', times: [soon], food: 'any', notes: T('ستظهر بعد دقيقتين تقريباً') },
        ];
        save(); render();
        toast(T('أضفنا أمثلة، أحدها بعد دقيقتين لتجربة التنبيه'));
        announce(T('تم تحميل أمثلة تجريبية'));
      }

      /* ---- الإشعارات ---- */
      function notifStatus() {
        const s = $('#n-status');
        if (!('Notification' in window)) { s.textContent = T('متصفحك لا يدعم إشعارات النظام، سنستخدم التنبيه داخل الصفحة والصوت.'); return; }
        const p = Notification.permission;
        s.textContent = p === 'granted' ? T('✔ إشعارات المتصفح مفعّلة.') : p === 'denied' ? T('الإشعارات محظورة. فعّلها من إعدادات الموقع في المتصفح.') : T('الإشعارات غير مفعّلة بعد.');
      }
      $('#n-perm').addEventListener('click', async () => {
        if (!('Notification' in window)) { notifStatus(); return; }
        try { await Notification.requestPermission(); } catch (e) { /* تجاهل */ }
        notifStatus();
      });
      $('#n-test').addEventListener('click', () => {unlockAudio();silence('test-x');
        const d = { key: 'test', med: { name: T('دواء تجريبي'), dose: T('جرعة تجريبية'), kind: '💊', food: 'after' } };
        const el = document.getElementById('al-test-' + 'x'); if (el) el.remove();
        fireAlert(d, 'test-x', false);
      });

      /* ---- الأشخاص ---- */
      const psel = $('#profile-select');
      function renderProfiles() {
        psel.innerHTML = profiles.map((p) => `<option value="${esc(p.id)}">${esc(pname(p.id))}</option>`).join('');
        psel.value = cur;
        $('#profile-del').hidden = cur === 'main';
      }
      function switchProfile(pid) {
        cur = pid; store.set('curProfile', cur);
        ({ meds, log } = loadP(cur));
        resetForm(); render(); renderProfiles(); syncAlerts();
      }
      psel.addEventListener('change', () => switchProfile(psel.value));
      $('#profile-add').addEventListener('click', () => {
        if (profiles.length >= 8) { toast(T('الحد الأقصى 8 أشخاص')); return; }
        const n = (window.prompt(T('اسم الشخص (مثال: أبي)')) || '').trim().slice(0, 30);
        if (!n) return;
        const id = uid(); profiles.push({ id, name: n }); store.set('profiles', profiles); switchProfile(id);
      });
      $('#profile-rename').addEventListener('click', () => {
        const p = profiles.find((x) => x.id === cur);
        const n = (window.prompt(T('اسم الشخص'), pname(cur)) || '').trim().slice(0, 30);
        if (!n) return;
        p.name = n; store.set('profiles', profiles); renderProfiles(); render();
      });
      $('#profile-del').addEventListener('click', () => {
        if (cur === 'main') return;
        if (!window.confirm(T('هل تريد حذف «{n}» وكل أدويته نهائياً؟', { n: pname(cur) }))) return;
        const gone = cur;
        profiles = profiles.filter((p) => p.id !== gone); store.set('profiles', profiles);
        try { localStorage.removeItem('sanad:' + PK('meds', gone)); localStorage.removeItem('sanad:' + PK('log', gone)); } catch (e) { /* تجاهل */ }
        switchProfile('main');
      });

      /* ---- تصدير / استيراد / طباعة ---- */
      const KINDS = ['💊', '🧴', '💉', '💧', '🧪'];
      $('#med-export').addEventListener('click', () => {
        if (!meds.length) { toast(T('لا توجد أدوية لتصديرها')); return; }
        const withImages=meds.some(m=>m.image)&&confirm(T('تضمين الصور؟ قد يزيد حجم الملف.'));const blob = new Blob([JSON.stringify({ app: 'sanad', version: 2, meds:meds.map(m=>({...m,image:withImages?m.image||'':''})), log }, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'sanad-meds-' + dateKey() + '.json';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        toast(T('تم حفظ ملف الأدوية'));
      });
      const clean = (m) => {
        if(!m||typeof m!=='object'||Array.isArray(m)||typeof m.name!=='string'||!m.name.trim()||m.name.length>120||!Array.isArray(m.times)||!m.times.length||m.times.length>1440||!m.times.every(t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t))||['dose','notes'].some(k=>m[k]!=null&&(typeof m[k]!=='string'||m[k].length>(k==='notes'?1000:120)))||m.image&&!validImg(m.image)||m.repeat&&!['daily','weekdays','interval'].includes(m.repeat)||m.repeat==='weekdays'&&(!Array.isArray(m.days)||!m.days.length||!m.days.every(x=>Number.isInteger(x)&&x>=0&&x<=6))||m.repeat==='interval'&&(!Number.isInteger(m.every)||m.every<2||m.every>60||!m.start)||m.stock!=null&&(!Number.isInteger(m.stock)||m.stock<0||m.stock>9999)||['start','end'].some(k=>m[k]!=null&&m[k]!==''&&(typeof m[k]!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(m[k])||!Number.isFinite(Date.parse(m[k]))||new Date(m[k]).toISOString().slice(0,10)!==m[k]))||m.start&&m.end&&m.end<m.start)throw Error('invalid');
        const times = [...new Set(m.times.filter((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t)))].sort((a, b) => toMin(a) - toMin(b));
        if (!m.name.trim() || !times.length) return null;
        return {
          id: /^[\w-]{3,40}$/.test(m.id) ? m.id : uid(), name: m.name.trim(), dose: m.dose || '', image:m.image||'',
          kind: KINDS.includes(m.kind) ? m.kind : '💊', times, food: Object.prototype.hasOwnProperty.call(FOOD, m.food) ? m.food : 'any',
          notes: m.notes || '', stock: Number.isFinite(m.stock) ? Math.max(0, Math.floor(m.stock)) : null,
          repeat: ['daily', 'weekdays', 'interval'].includes(m.repeat) ? m.repeat : 'daily',
          days: Array.isArray(m.days) ? [...new Set(m.days.filter((x) => Number.isInteger(x) && x >= 0 && x <= 6))] : [],
          every: Number.isInteger(m.every) ? Math.min(60, Math.max(2, m.every)) : 2,
          start: /^\d{4}-\d{2}-\d{2}$/.test(m.start) ? m.start : null, end: /^\d{4}-\d{2}-\d{2}$/.test(m.end) ? m.end : null,
        };
      };
      $('#med-import-btn').addEventListener('click', () => $('#med-import').click());
      $('#med-import').addEventListener('change', (e) => {
        const file = e.target.files[0]; e.target.value = '';
        if (!file) return; if(file.size>45e6){toast(T("ملف غير صالح، اختر ملفاً تم تصديره من سند."));return;}
        const rdr = new FileReader();
        rdr.onload = () => {
          try {
            const data = JSON.parse(rdr.result);
            if(!data||!Array.isArray(data.meds)||data.meds.length>100)throw Error('invalid');const list=data.meds.map(clean);if(new Set(list.map(m=>m.id)).size!==list.length)throw Error('duplicate');
            if (meds.length && !window.confirm(T('سيتم استبدال أدويتك الحالية بالموجودة في الملف. هل تريد المتابعة؟'))) return;
            const nl = {};
            if(data.log!=null&&(typeof data.log!=='object'||Array.isArray(data.log)))throw Error('invalid log');
            Object.entries(data.log||{}).forEach(([d,v])=>{
              if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!Number.isFinite(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d||!v||typeof v!=='object'||Array.isArray(v))throw Error('invalid log');
              nl[d]={};Object.entries(v).forEach(([k,s])=>{if(!/^[\w-]{3,40}\|([01]\d|2[0-3]):[0-5]\d$/.test(k)||!['taken','skipped'].includes(s))throw Error('invalid log');nl[d][k]=s;});
            });
            const mk=PK('meds',cur),lk=PK('log',cur),oldM=store.get(mk,[]);
            if(!store.set(mk,list))throw Error('storage');if(!store.set(lk,nl)){store.set(mk,oldM);throw Error('storage');}meds=list;log=nl;resetForm();render();
            toast(T('تم استيراد {n} دواء', { n: list.length }));
          } catch (err) { toast(T('ملف غير صالح، اختر ملفاً تم تصديره من سند.')); }
        };
        rdr.readAsText(file);
      });
      $('#med-print').addEventListener('click', () => {
        if (!meds.length) { toast(T('لا توجد أدوية للطباعة')); return; }
        const vals = [];
        for (let i = 0; i < 7; i++) { const d = new Date(); d.setDate(d.getDate() - i); const l = log[dateKey(d)] || {}, ds = doses(d); if (ds.length) vals.push(ds.filter((x) => l[x.key] === 'taken').length / ds.length); }
        const avg = vals.length ? Math.round((vals.reduce((s, v) => s + v, 0) / vals.length) * 100) : 0;
        $('#print-sheet').innerHTML = `<h1>${esc(T('جدول أدويتي'))}${profiles.length > 1 ? ' — ' + esc(pname(cur)) : ''}</h1><p>${esc(new Date().toLocaleDateString(LOCALES[lang], { dateStyle: 'full' }))}</p>
          <table><thead><tr><th>${esc(T('الدواء'))}</th><th>${esc(T('الجرعة'))}</th><th>${esc(T('مواعيد التناول'))}</th><th>${esc(T('مع الأكل؟'))}</th><th>${esc(T('ملاحظات'))}</th><th>${esc(T('المتبقي'))}</th></tr></thead><tbody>
          ${meds.map((m) => `<tr><td>${imgHTML(m.image,imageLabel(m.name),'print-thumb')}${esc(m.kind || '💊')} ${esc(m.name)}</td><td>${esc(m.dose || '')}</td><td>${m.times.map((t) => fmt(t)).join(lang === 'ar' ? '\u060c ' : ', ')}<br><small>${esc(schedText(m))}</small></td><td>${esc(food(m.food))}</td><td>${esc(m.notes || '')}</td><td>${typeof m.stock === 'number' ? m.stock : ''}</td></tr>`).join('')}
          </tbody></table><p>${esc(T('نسبة الالتزام خلال آخر 7 أيام: {a}%', { a: avg }))}</p><p><small>${esc(T('هذا الجدول للتذكير فقط وليس بديلاً عن استشارة الطبيب أو الصيدلي.'))}</small></p>`;
        window.print();
      });

      $('#n-calendar').addEventListener('click', () => {
        const all=meds.flatMap(m=>m.times.map(time=>({med:m,time}))); if(!all.length){toast('أضف موعد دواء أولًا');return;}
        const escI = s=>String(s||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
        const stamp = new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');
        const localDate = d=>dateKey(d).replace(/-/g,'');
        const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//RAFIQ//Medication Schedule//AR','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
        for (const x of all) {const [hh,mm]=x.time.split(':');const dt=new Date((x.med.start||dateKey())+'T00:00:00');dt.setHours(+hh,+mm,0,0);if(x.med.repeat==='weekdays'){if(!x.med.days?.length)continue;while(!x.med.days.includes(dt.getDay()))dt.setDate(dt.getDate()+1);}if(x.med.end&&dateKey(dt)>x.med.end)continue;const rule='FREQ='+(x.med.repeat==='weekdays'?'WEEKLY;BYDAY='+x.med.days.map(i=>['SU','MO','TU','WE','TH','FR','SA'][i]).join(','):'DAILY'+(x.med.repeat==='interval'?';INTERVAL='+x.med.every:''))+(x.med.end?';UNTIL='+x.med.end.replace(/-/g,'')+'T235959':'');
          const start=localDate(dt)+'T'+hh+mm+'00';lines.push('BEGIN:VEVENT','UID:'+cur+'-'+x.med.id+'-'+hh+mm+'@sanad.local','DTSTAMP:'+stamp,'DTSTART:'+start,'DURATION:PT1M','RRULE:'+rule,'SUMMARY:'+escI(T('حان موعد الدواء')+' '+pname(cur)+' — '+x.med.name),'DESCRIPTION:'+escI([x.med.dose,FOOD[x.med.food],x.med.notes].filter(Boolean).join(' - ')),'BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:'+escI(T('حان موعد الدواء')+' '+pname(cur)+' — '+x.med.name),'END:VALARM','END:VEVENT');}
        lines.push('END:VCALENDAR');downloadFile('rafiq-medications.ics',lines.join('\r\n')+'\r\n','text/calendar;charset=utf-8');
        toast('تم تجهيز ملف التقويم؛ استورده في تطبيق التقويم.');
      });
      /* ---- بدء التشغيل ---- */
      notifStatus();
      resetForm(); renderProfiles();
      render();
      setInterval(tick, 1000);
      window.addEventListener('storage',e=>{if(!e.key)return;if(e.key==='sanad:alerts-v2'){alerts=store.get('alerts-v2',{});return;}if(e.key==='sanad:profiles'||e.key.startsWith('sanad:meds')||e.key.startsWith('sanad:log')){profiles=store.get('profiles',profiles);if(!profiles.some(p=>p.id===cur))cur='main';({meds,log}=loadP(cur));renderProfiles();render();}});
      window.addEventListener("focus",tick);document.addEventListener("visibilitychange",()=>{if(!document.hidden)tick();});
      setTimeout(tick, 1500);

      function relang() {
        render(); renderFormTimes(); notifStatus(); renderDays(); renderProfiles();
        const em = editing && meds.find((x) => x.id === editing);
        $('#form-title').textContent = em ? T('تعديل: {n}', { n: em.name }) : T('إضافة دواء');
        $('#m-submit').textContent = em ? T('حفظ التعديلات') : T('حفظ الدواء');
      }
      return { render, relang };
    })();

    /* ===================== شرح فكرة كل أداة ===================== */
    const P = (t) => `<p class="st-p">${t}</p>`;
    const Q = (t) => `<blockquote class="st-quote">${t}</blockquote>`;
    const UL = (a) => `<ul class="st-list">${a.map((x) => `<li>${x}</li>`).join('')}</ul>`;
    const OL = (a) => `<ol class="st-steps">${a.map(([h, t]) => `<li><strong>${h}</strong><span>${t}</span></li>`).join('')}</ol>`;
    const IMP = (a) => `<div class="st-impact">${a.map(([i, h, t]) => `<div class="st-card"><span class="st-ic" aria-hidden="true">${i}</span><strong>${h}</strong><span>${t}</span></div>`).join('')}</div>`;
    const NOTE = (t) => `<p class="st-note">${t}</p>`;
    const TABS = ['❤️ قصتنا', '🧩 المشكلة', '💡 الحل', '🌍 الأثر'];

    const STORIES = {
      home: {
        hook: 'تقنية صغيرة قد تصنع فرقًا كبيرًا في يوم إنسان',
        panels: [
          P('بدأت الفكرة من أسئلة بسيطة: ماذا لو استطاع شخص أصم أن يطلب المساعدة وهو واثق أن أحدًا سيفهمه؟ وماذا لو تذكّر أبوك دواءه في موعده دون أن يتصل به أحد؟') +
            P('«رفيق» منصة مساعدة تجمع أدوات الوصول والتواصل وتذكير الأدوية لدعم استقلالية الأشخاص ذوي الإعاقة.') +
            Q('أجمل التقنيات هي التي تخدم الإنسان بهدوء، دون أن تطلب منه أن يتعلّم كيف يستخدمها.'),
          P('ثلاث مشكلات يومية يعيشها كثيرون بصمت:') +
            UL(['<strong>حاجز التواصل</strong> بين الصم والسامعين.', '<strong>حيرة الفرز:</strong> أين أضع البطارية؟ وأين أرمي الزيت المستعمل؟', '<strong>نسيان الدواء</strong> عند كبار السن والمرضى.']) +
            P('والأصعب أن الحلول المتاحة غالبًا معقدة، أو تطلب حسابًا، أو لا تخاطب الناس بعربية بسيطة.'),
          P('منصة واحدة وثلاث أدوات، تقوم على ثلاثة مبادئ: <strong>بساطة</strong> تناسب الجميع، و<strong>إتاحة</strong> لكل القدرات، و<strong>خصوصية</strong> تُبقي بياناتك عندك.') +
            OL([['افتح الموقع', 'بلا تسجيل ولا تثبيت.'], ['اختر الأداة', 'من القائمة أو من الصفحة الرئيسية.'], ['استفد في ثوانٍ', 'واجهات كبيرة وواضحة وخطوات قليلة.']]),
          IMP([['♿', 'شمول', 'تباين عالٍ وتكبير للخط وتنقّل بالكيبورد وتوافق مع قارئ الشاشة.'], ['🔒', 'خصوصية', 'لا حسابات ولا خوادم، وكل شيء يعمل داخل متصفحك.'], ['🤝', 'مجتمع أقوى', 'أدوات تحمي وتوعّي وتقرّب الناس من بعضهم.']]),
        ],
      },
      access:{hook:'التواصل حق للجميع',panels:[P('أدوات الوصول تساعد على قراءة النص والتواصل والتنقل باستقلالية.'),P('قد تكون القراءة أو المحادثة أو التنقل صعبة دون وسيلة مناسبة.'),P('استخدم القارئ الصوتي والمحادثة والأوامر وبطاقة الطوارئ.'),P('اختر الأداة المناسبة لك، مع حفظ اختياري للبيانات محليًا.')]},
      sign: {
        hook: 'الصمت ليس عجزًا.. الحاجز الحقيقي أننا لا نعرف كيف نُصغي بأعيننا',
        panels: [
          P('تخيّل أنك في صيدلية أو عيادة وتريد أن تقول «أحتاج مساعدة»، لكن لا أحد حولك يفهم إشارتك. هذا الموقف يعيشه كثير من الصم، ليس لأنهم بلا لغة، بل لأن من حولهم لا يعرفونها.') +
            P('أضفنا لوحة تواصل عربية وقاموسًا مرئيًا قابلًا للتوسعة، مع تجربة محدودة لأوضاع اليد.') +
            Q('حين نفهم بعضنا، يصير العالم أقرب.'),
          UL(['يقدّر الاتحاد العالمي للصم أن نحو 70 مليون أصم حول العالم يستخدمون لغات الإشارة.', 'المترجمون المتخصصون قليلون وغير متاحين في كل مكان ولا في كل وقت.', 'في المواقف العاجلة (طبيب، بنك، مواصلات) قد لا يوجد من يفهم الإشارة.', 'الكتابة ليست دائمًا حلًا، فلغة الإشارة لها قواعدها الخاصة المختلفة عن لغة الكتابة.']),
          P('نستخدم كاميرا جهازك ونموذجًا للتعرف على اليد يرصد 21 نقطة فيها، ثم نحوّل شكل الأصابع إلى كلمة تُضاف للجملة وتُنطق بصوت عالٍ.') +
            OL([['شغّل الكاميرا', 'أظهر يدًا أو يدين أمام الكاميرا في مكان مضاء.'], ['ثبّت الإشارة', 'لحظة قصيرة حتى يمتلئ المؤشر الأخضر.'], ['اقرأ واسمع', 'تظهر الكلمة في الجملة ويمكنك نطقها أو نسخها.']]) +
            P('<strong>ما يميّزه:</strong> يعمل من المتصفح بلا تطبيق ولا حساب، والفيديو لا يغادر جهازك.'),
          IMP([['🧏', 'للصم وضعاف السمع', 'استقلالية أكبر في المواقف اليومية.'], ['👨‍👩‍👧', 'للأسرة والأصدقاء', 'بداية سهلة لتعلّم الإشارات الأساسية.'], ['🏥', 'للمؤسسات', 'استقبال أكثر شمولًا في العيادات والبنوك والمدارس.']]) +
            NOTE('<strong>بصدق:</strong> هذه نسخة تجريبية تتعرف على 21 وضعًا تجريبيًا لليد غير معتمدة، وهي مصمّمة لتتوسع بإضافة إشارات جديدة أو بنموذج تعلّم آلي مدرّب على لغة الإشارة العربية.'),
        ],
      },
      waste: {
        hook: 'ما نرميه اليوم يعود إلينا غدًا.. في هوائنا وأرضنا وطعامنا',
        panels: [
          P('في كل بيت سلة مهملات، وفي هذه السلة أشياء كثيرة كان يمكن أن تبدأ حياة جديدة: ورقة تصير ورقة، وقشر الخضار يصير سمادًا، وزجاجة تصير مزهرية.') +
            P('لكن أغلبنا يرمي كل شيء معًا لأننا ببساطة لا نعرف: أين نضع هذا؟') +
            Q('طفل يتعلّم الفرز اليوم يحمي مدينته غدًا.'),
          UL(['الناس يحتارون بين حاويات كثيرة ولا يجدون إجابة سريعة بالعربية.', 'الخلط بين الأنواع قد يُفسد دفعة كاملة قابلة للتدوير.', 'مواد خطرة (بطاريات، زيوت، أدوية منتهية) تُرمى مع القمامة العادية.', 'يُهدَر ما يمكن إعادة استخدامه أو تحويله إلى سماد.']),
          P('اكتب اسم أي مخلّف فتعرف فورًا <strong>أين تضعه</strong>، و<strong>كيف تجهّزه</strong>، وما <strong>البديل الذكي عن الرمي</strong>.') +
            OL([['ابحث', 'اكتب الاسم أو اختر الفئة.'], ['جهّز', 'اشطف أو افرد أو افصل حسب الإرشاد.'], ['ضع أو أعد الاستخدام', 'الحاوية الصحيحة أو فكرة لإعادة الاستخدام.']]) +
            P('<strong>ما يميّزه:</strong> «تحدّي الفرز» يحوّل التعلّم إلى لعبة ممتعة للأطفال والكبار.'),
          IMP([['🏠', 'للأسرة', 'عادة يومية بسيطة تقلّل ما يُرمى.'], ['🏫', 'للمدارس', 'نشاط تفاعلي لتعليم الأطفال حماية البيئة.'], ['🌱', 'للبيئة', 'مخلفات أقل في المقالب وموارد أكثر تعود للاستخدام.']]) +
            NOTE('<strong>تنبيه:</strong> أسماء الحاويات وألوانها إرشادية وتختلف من منطقة لأخرى، فتأكد من نظام الجمع في حيّك.'),
        ],
      },
      meds: {
        hook: 'جرعة منسيّة قد تكون الفرق بين يوم عادي ويوم صعب',
        panels: [
          P('كم مرة سألتَ أحد والديك: «هل أخذت دواءك؟». السؤال يحمل حبًّا وقلقًا في آن واحد، لكنك لا تستطيع أن تكون بجانبهم في كل موعد.') +
            P('هذه الأداة تحاول أن تكون ذلك الصوت اللطيف الذي يقول في الوقت المناسب: «حان موعد دوائك».') +
            Q('الاهتمام الصغير في وقته يصنع فرقًا كبيرًا.'),
          UL(['تشير تقارير لمنظمة الصحة العالمية إلى أن نحو نصف المرضى الذين يتناولون علاجًا طويل الأمد لا يلتزمون به كما وُصف.', 'تعدّد الأدوية والمواعيد يربك كبار السن.', 'كثير من التطبيقات معقدة، بخط صغير، وتتطلب حسابًا.', 'نسيان الجرعات قد يضعف أثر العلاج.']),
          P('واجهة <strong>كبيرة وواضحة</strong> تذكّرك بالصوت والنطق والإشعار، وتسجّل التزامك بضغطة واحدة.') +
            OL([['أضف دواءك', 'الاسم والجرعة ومواعيد اليوم.'], ['استقبل التذكير', 'صوت ونطق وإشعار في الموعد.'], ['اضغط «تناولته»', 'وتابع التزامك خلال الأسبوع.']]) +
            P('<strong>ما يميّزه:</strong> بلا حساب ولا خوادم، وبياناتك تبقى على جهازك.'),
          IMP([['🧓', 'لكبار السن', 'استقلالية وثقة في إدارة أدويتهم.'], ['💞', 'للأسرة', 'طمأنينة بأن الدواء لن يُنسى.'], ['📈', 'للالتزام العلاجي', 'متابعة واضحة تشجّع على الاستمرار.']]) +
            NOTE('<strong>تنبيه طبي:</strong> الأداة للتذكير فقط، ولا تغني عن استشارة الطبيب أو الصيدلي.'),
        ],
      },
    };

    $$('[data-story]').forEach((box) => {
      const key = box.dataset.story, s = STORIES[key];
      if (!s) return;
      box.innerHTML = `
        <div class="story-head"><p class="story-kicker">فكرة المشروع</p><h2 class="story-title" id="st-${key}">${s.hook}</h2></div>
        <div class="story-tabs" role="tablist" aria-label="شرح الفكرة">
          ${TABS.map((t, i) => `<button type="button" class="story-tab" role="tab" id="stab-${key}-${i}" aria-controls="span-${key}-${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${t}</button>`).join('')}
        </div>
        ${s.panels.map((html, i) => `<div class="story-panel" role="tabpanel" id="span-${key}-${i}" aria-labelledby="stab-${key}-${i}" tabindex="0"${i === 0 ? '' : ' hidden'}>${html}</div>`).join('')}`;
      box.setAttribute('role', 'region');
      box.setAttribute('aria-labelledby', 'st-' + key);
      const tabs = $$('[role="tab"]', box), panels = $$('[role="tabpanel"]', box);
      const select = (i, focus) => {
        tabs.forEach((t, j) => { t.setAttribute('aria-selected', String(i === j)); t.tabIndex = i === j ? 0 : -1; panels[j].hidden = i !== j; });
        if (focus) tabs[i].focus();
      };
      tabs.forEach((t, i) => {
        t.addEventListener('click', () => select(i));
        t.addEventListener('keydown', (e) => {
          const n = tabs.length;
          let k = null;
          if (e.key === 'ArrowLeft') k = (i + (lang==='ar'?1:n-1)) % n;          /* RTL: اليسار = التالي */
          else if (e.key === 'ArrowRight') k = (i + (lang==='ar'?n-1:1)) % n;
          else if (e.key === 'Home') k = 0;
          else if (e.key === 'End') k = n - 1;
          if (k !== null) { e.preventDefault(); select(k, true); }
        });
      });
    });

    /* ===================== التشغيل ===================== */
    window.RafiqAccess = { nextDose: () => { Meds.render(); const label = $('#med-count-label').textContent; return label && label !== T('لا توجد مواعيد') ? 'الجرعة المجدولة التالية: ' + label : T('لا توجد مواعيد دواء مجدولة.'); } };
    document.addEventListener("rafiq-language",e=>{lang=e.detail;prefs.lang=lang;applyPrefs();Sign.relang();Meds.relang();});
    window.RafiqSignData=Logic.SIGNS;window.RafiqSignCats=Logic.SIGN_CATS;
    applyPrefs();
    route();
  })();
}
