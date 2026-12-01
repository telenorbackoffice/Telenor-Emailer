const crypto = require('crypto');
const { make } = require('../lib/auth');
const h = x => crypto.createHash('sha256').update(String(x)).digest();
const eq = (a, b) => crypto.timingSafeEqual(h(a), h(b));
const res = (c, o) => ({ statusCode: c, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) });
exports.handler = async ev => {
  if (ev.httpMethod !== 'POST') return res(405, { ok: false, error: 'POST only' });
  if (!process.env.AUTH_SECRET) return res(500, { ok: false, error: 'Server not configured: set AUTH_SECRET in Netlify' });
  let d = {};
  try { d = JSON.parse(ev.body || '{}'); } catch {}
  const U = process.env.BACKOFFICE_USER || 'backoffice';
  const P = process.env.BACKOFFICE_PASS || 'backoffice';
  const ok = eq(d.username || '', U) & eq(d.password || '', P);
  if (!ok) { await new Promise(r => setTimeout(r, 1000)); return res(401, { ok: false, error: 'Wrong username or password' }); }
  return res(200, { ok: true, token: make() });
};
