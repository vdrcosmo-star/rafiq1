// Upstash Redis over REST (no extra dependency).
const U = process.env.UPSTASH_REDIS_REST_URL, K = process.env.UPSTASH_REDIS_REST_TOKEN;
exports.ready = () => !!(U && K);
exports.r = async (...cmd) => {
  const res = await fetch(U, { method: 'POST', headers: { Authorization: 'Bearer ' + K }, body: JSON.stringify(cmd) });
  const j = await res.json();
  if (j.error) throw new Error(j.error);
  return j.result;
};
