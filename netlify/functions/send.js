const nodemailer = require('nodemailer');
const { verify } = require('../lib/auth');
const res = (c, o) => ({ statusCode: c, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) });
const okMail = s => /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(s);
exports.handler = async ev => {
  if (ev.httpMethod !== 'POST') return res(405, { ok: false, error: 'POST only' });
  const token = (ev.headers.authorization || '').replace(/^Bearer /, '');
  if (!verify(token)) return res(401, { ok: false, error: 'Not signed in' });
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) return res(500, { ok: false, error: 'Server not configured: set GMAIL_USER and GMAIL_APP_PASSWORD in Netlify' });
  try {
    const d = JSON.parse(ev.body);
    const cc = String(d.cc || '').split(',').map(s => s.trim()).filter(Boolean);
    if (!okMail(d.to || '') || cc.length > 20 || cc.some(c => !okMail(c))) return res(400, { ok: false, error: 'Invalid recipient address' });
    const tr = nodemailer.createTransport({ service: 'gmail', auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD } });
    await tr.sendMail({
      from: `"${String(d.fromName || 'Service Centre').replace(/["\r\n]/g, '')}" <${process.env.GMAIL_USER}>`,
      to: d.to, cc: cc.length ? cc : undefined, subject: String(d.subject || '').replace(/[\r\n]/g, ' '), html: d.html,
      attachments: (d.attachments || []).slice(0, 4).map(a => ({ filename: a.name, content: a.data, encoding: 'base64', contentType: a.type }))
    });
    return res(200, { ok: true });
  } catch (e) { return res(500, { ok: false, error: e.message }); }
};
