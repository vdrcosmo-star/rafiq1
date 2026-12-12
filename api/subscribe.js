const crypto = require('crypto');
const { r, ready } = require('./_store');
// Only real browser push services are accepted (prevents abuse as an open relay).
const PUSH_HOST = /^https:\/\/(fcm\.googleapis\.com|[\w.-]+\.push\.services\.mozilla\.com|[\w.-]+\.push\.apple\.com|[\w.-]+\.notify\.windows\.com)\//;
const id = (e) => crypto.createHash('sha256').update(e).digest('hex').slice(0, 32);
const str = (v, n) => String(v || '').slice(0, n);
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!ready()) return res.status(503).json({ ok: false });
  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const ep = b.sub && b.sub.endpoint;
  if (typeof ep !== 'string' || ep.length > 700 || !PUSH_HOST.test(ep)) return res.status(400).json({ ok: false });
  const sid = id(ep);
  if (req.method === 'DELETE') { await r('DEL', 'sub:' + sid); await r('SREM', 'subs', sid); return res.status(200).json({ ok: true }); }
  if (req.method !== 'POST') return res.status(405).end();
  const k = b.sub.keys || {};
  if (typeof k.p256dh !== 'string' || typeof k.auth !== 'string') return res.status(400).json({ ok: false });
  try { new Intl.DateTimeFormat('en', { timeZone: b.tz }); } catch { return res.status(400).json({ ok: false }); }
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 400).map((m) => ({
    t: /^\d{2}:\d{2}$/.test(m.t) ? m.t : null,
    repeat: ['daily', 'weekdays', 'interval'].includes(m.repeat) ? m.repeat : 'daily',
    days: (Array.isArray(m.days) ? m.days : []).filter((d) => d >= 0 && d <= 6),
    every: Math.min(365, Math.max(1, +m.every || 1)),
    start: /^\d{4}-\d{2}-\d{2}$/.test(m.start) ? m.start : null,
    end: /^\d{4}-\d{2}-\d{2}$/.test(m.end) ? m.end : null,
  })).filter((m) => m.t);
  const rec = { sub: { endpoint: ep, keys: { p256dh: k.p256dh, auth: k.auth } }, tz: b.tz, items,
    msg: { title: str(b.msg && b.msg.title, 80) || 'حان موعد الدواء', body: str(b.msg && b.msg.body, 160) } };
  await r('SET', 'sub:' + sid, JSON.stringify(rec));
  await r('SADD', 'subs', sid);
  res.status(200).json({ ok: true, count: items.length });
};
