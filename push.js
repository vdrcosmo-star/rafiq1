// Background reminders via Web Push. Needs the /api functions (see SETUP-PUSH.md); hides itself otherwise.
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const T = (s) => (window.Rafiq && Rafiq.T ? Rafiq.T(s) : s);
  const box = $('push-box'), btn = $('push-toggle'), st = $('push-status');
  if (!box || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    if (box && /iPad|iPhone|iPod/.test(navigator.userAgent)) { box.hidden = false; btn.hidden = true; st.textContent = T('على الآيفون: اختر مشاركة ثم «إضافة إلى الشاشة الرئيسية» وافتح رفيق منها لتفعيل هذه الميزة.'); }
    return;
  }
  const FLAG = 'sanad:push';
  const on = () => { try { return localStorage.getItem(FLAG) === '1'; } catch { return false; } };
  const say = (s) => { st.textContent = s; };
  const b64 = (s) => Uint8Array.from(atob((s + '='.repeat((4 - (s.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const label = () => { btn.textContent = on() ? T('إيقاف التنبيه والتطبيق مغلق') : T('تفعيل التنبيه والتطبيق مغلق'); btn.setAttribute('aria-pressed', String(on())); };
  let key = null;
  function items() { // times + recurrence only; no medicine names ever leave the device
    const out = [], today = new Date().toISOString().slice(0, 10);
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!/^sanad:meds(:|$)/.test(k)) continue;
      let list; try { list = JSON.parse(localStorage.getItem(k)); } catch { continue; }
      if (!Array.isArray(list)) continue;
      for (const m of list) {
        if (m.end && m.end < today) continue;
        for (const t of m.times || []) out.push({ t, repeat: m.repeat || 'daily', days: m.days || [], every: m.every || 1, start: m.start || null, end: m.end || null });
      }
    }
    return out;
  }
  async function sync() {
    if (!on()) return;
    try {
      const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
      if (!sub) { localStorage.removeItem(FLAG); label(); return; }
      const r = await fetch('/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        sub: sub.toJSON(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone, items: items(),
        msg: { title: T('حان موعد الدواء'), body: T('افتح رفيق لتسجيل الجرعة.') } }) });
      if (!r.ok) throw 0;
    } catch { say(T('تعذّر تحديث المواعيد على الخادم. سنحاول مرة أخرى عند فتح التطبيق.')); }
  }
  let timer; const later = () => { clearTimeout(timer); timer = setTimeout(sync, 1500); };
  const set = Storage.prototype.setItem, del = Storage.prototype.removeItem; // re-sync whenever a schedule changes
  Storage.prototype.setItem = function (k, v) { set.call(this, k, v); if (/^sanad:meds(:|$)/.test(k)) later(); };
  Storage.prototype.removeItem = function (k) { del.call(this, k); if (/^sanad:meds(:|$)/.test(k)) later(); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  async function enable() {
    if ((await Notification.requestPermission()) !== 'granted') return say(T('لم يتم السماح بالإشعارات. فعّلها من إعدادات المتصفح ثم أعد المحاولة.'));
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
    localStorage.setItem(FLAG, '1'); await sync(); label();
    say(T('تم التفعيل. ستصلك إشعارات الجرعات حتى لو كان التطبيق مغلقًا.'));
  }
  async function disable() {
    const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
    if (sub) { try { await fetch('/api/subscribe', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sub: sub.toJSON() }) }); } catch {} await sub.unsubscribe(); }
    localStorage.removeItem(FLAG); label(); say(T('تم الإيقاف وحذف المواعيد من الخادم.'));
  }
  btn.addEventListener('click', async () => { btn.disabled = true; try { on() ? await disable() : await enable(); } catch { say(T('تعذّر إكمال العملية. جرّب مرة أخرى.')); } btn.disabled = false; });
  fetch('/api/vapid', { cache: 'no-store' }).then((r) => r.ok ? r.json() : Promise.reject()).then((j) => { key = j.key; box.hidden = false; label(); sync(); }).catch(() => {});
})();
