// Small in-memory rate limiter (per IP + key). Old entries are cleaned every 10 minutes.
const buckets = new Map();
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of buckets) if (now > v.reset) buckets.delete(k);
}, 10 * 60e3).unref();

function hit(key, max, windowMs) {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || now > b.reset) { b = { n: 0, reset: now + windowMs }; buckets.set(key, b); }
  b.n++;
  return b.n > max;
}
const clear = (key) => buckets.delete(key);

// Express middleware: rateLimit("contact", 5, 60 * 60e3)
const rateLimit = (name, max, windowMs, message = "Too many requests. Please try again later.") =>
  (req, res, next) => (hit(`${name}:${req.ip}`, max, windowMs) ? res.status(429).json({ error: message }) : next());

module.exports = { rateLimit, hit, clear };
