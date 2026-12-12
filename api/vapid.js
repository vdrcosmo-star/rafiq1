module.exports = (req, res) => {
  const k = process.env.VAPID_PUBLIC_KEY;
  res.setHeader('Cache-Control', 'no-store');
  if (!k || !require('./_store').ready()) return res.status(503).json({ ok: false });
  res.status(200).json({ ok: true, key: k });
};
