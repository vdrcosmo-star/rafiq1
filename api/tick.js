// Called every minute by an external scheduler. Sends a Web Push for every reminder due now.
const webpush = require('web-push');
const { r, ready } = require('./_store');
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
function localAt(tz, d) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short' }).formatToParts(d).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}`, dow: DOW.indexOf(p.weekday) };
}
function active(m, L) { // same rules as activeOn() in app.js
  if (m.start && L.date < m.start) return false;
  if (m.end && L.date > m.end) return false;
  if (m.repeat === 'weekdays') return m.days.includes(L.dow);
  if (m.repeat === 'interval') return Math.round((Date.parse(L.date) - Date.parse(m.start || L.date)) / 864e5) % m.every === 0;
  return true;
}
module.exports = async (req, res) => {
  const secret = process.env.CRON_SECRET;
  const given = (req.headers.authorization || '').replace(/^Bearer /, '') || req.query.key;
  if (!secret || given !== secret) return res.status(401).end();
  if (!ready() || !process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) return res.status(503).end();
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:admin@example.com', process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
  const ids = await r('SMEMBERS', 'subs');
  const rows = ids.length ? await r('MGET', ...ids.map((i) => 'sub:' + i)) : [];
  let sent = 0, gone = 0;
  await Promise.allSettled(ids.map(async (sid, i) => {
    if (!rows[i]) { await r('SREM', 'subs', sid); return; }
    const rec = JSON.parse(rows[i]);
    // Look back 2 minutes so a late scheduler run does not lose a dose; dedupe per minute.
    for (let back = 2; back >= 0; back--) {
      const L = localAt(rec.tz, new Date(Date.now() - back * 60000));
      if (!rec.items.some((m) => m.t === L.time && active(m, L))) continue;
      if (!(await r('SET', `sent:${sid}:${L.date}T${L.time}`, '1', 'NX', 'EX', 7200))) continue;
      try {
        await webpush.sendNotification(rec.sub, JSON.stringify({ title: rec.msg.title, body: rec.msg.body, tag: 'rafiq-' + L.time }), { TTL: 3600, urgency: 'high' });
        sent++;
      } catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410) { gone++; await r('DEL', 'sub:' + sid); await r('SREM', 'subs', sid); return; }
      }
    }
  }));
  res.status(200).json({ ok: true, subs: ids.length, sent, gone });
};
module.exports._t = { localAt, active };
