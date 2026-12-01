const crypto = require('crypto');
const secret = () => process.env.AUTH_SECRET || '';
const sign = p => crypto.createHmac('sha256', secret()).update(p).digest('base64url');
exports.make = () => {
  const p = Buffer.from(JSON.stringify({ exp: Date.now() + 8 * 3600e3 })).toString('base64url');
  return p + '.' + sign(p);
};
exports.verify = t => {
  if (!secret()) return false;
  const [p, s] = String(t || '').split('.');
  if (!p || !s) return false;
  const e = sign(p);
  if (s.length !== e.length || !crypto.timingSafeEqual(Buffer.from(s), Buffer.from(e))) return false;
  try { return JSON.parse(Buffer.from(p, 'base64url').toString()).exp > Date.now(); } catch { return false; }
};
