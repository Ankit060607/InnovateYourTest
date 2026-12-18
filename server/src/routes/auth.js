import { Router } from 'express';
import crypto from 'crypto';
import { User } from '../models/index.js';
import { Institution, Otp, key } from '../models/erp.js';
import { sign, auth, w } from '../middleware/auth.js';
import { deliverOtp } from '../services/otp.js';
import { STAFF_DEFAULT } from '../data/permissions.js';
import { sendMail } from '../services/mail.js';
import jwt from 'jsonwebtoken';
import { Notif } from '../models/extra.js';
const r = Router();
export const phone = (p = '') => { const d = String(p).replace(/\D/g, ''); return d.length === 10 ? '91' + d : d; };
const hash = (c) => crypto.createHash('sha256').update(c + process.env.JWT_SECRET).digest('hex');
const bad = (res, s, m) => res.status(s).json({ error: m });
// Staff cannot log in until their school/college admin approves them
const contact = () => ` Please contact administration: ${[process.env.ADMIN_EMAIL, process.env.ADMIN_WHATSAPP && '+' + process.env.ADMIN_WHATSAPP].filter(Boolean).join(' / ') || 'support'}.`;
const staffBlock = (u) => (u?.role === 'institution' ? (u.approval === 'rejected' ? 'Permission not granted. The platform administration rejected the registration of your school/college.' + contact()
  : u.approval === 'pending' ? 'Approval pending. Your registration is waiting for verification by the platform administration.' + contact() : null)
  : u?.role !== 'staff' || u.approval === 'approved' ? null
  : u.approval === 'rejected' ? 'Your staff request was declined by your school or college. Please contact the admin.'
  : 'Your account is waiting for approval from your school or college. You can log in after the admin approves it.');

// EVERYONE signs in with their EMAIL only (student, staff, school/college, self learner, platform admin).
// Students are created by their school (see routes/students.js) and the school must enter the student's email.
// The OTP is sent to that email, and a correct OTP verifies it. No Student ID / mobile login any more.
const EMAIL_RE = /^\S+@\S+\.\S+$/;
const normEmail = (e) => String(e || '').toLowerCase().trim();
// The platform admin is the email in .env (ADMIN_EMAIL). If that account is missing or has another role, it is created / promoted
// automatically, so `npm run seed:admin` is no longer needed. The OTP still goes to that email, so only its owner can sign in.
async function ensureAdmin(email) {
  const ae = normEmail(process.env.ADMIN_EMAIL), wa = String(process.env.ADMIN_WHATSAPP || '').replace(/\D/g, '');
  if (!ae || email !== ae) return;
  await User.updateOne({ email }, { $set: { role: 'superadmin', approval: 'approved', ...(wa ? { whatsapp: wa } : {}) }, $setOnInsert: { name: 'InnovateYourTest Admin' } }, { upsert: true });
}
async function loginUser(b) {
  const email = normEmail(b.email);
  if (!EMAIL_RE.test(email)) return null;
  await ensureAdmin(email);
  return User.findOne({ email });
}
const NOT_FOUND = 'No account found with this email. Students must use the email their school entered at admission. New staff, schools and self learners can create an account.';

r.post('/register', w(async (req, res) => {
  const { role, name, email, whatsapp, institutionId, otherName, otherType, otherCity, otherState } = req.body;
  const mail = normEmail(email);
  if (role === 'student') return bad(res, 403, 'Students cannot create their own account. Your school adds you at admission with your email, and you then sign in with that email. Self learners can register as “Self learner”.');
  if (!['institution', 'staff', 'learner'].includes(role)) return bad(res, 400, 'Choose school/college, staff or self learner');
  if (!EMAIL_RE.test(mail)) return bad(res, 400, 'A valid email is required. You will sign in with this email.');
  if (!name || phone(whatsapp).length < 11) return bad(res, 400, 'Name and WhatsApp number are required');
  if (await User.findOne({ email: mail })) return bad(res, 409, 'This email is already registered. Please log in.');

  if (role === 'learner') {   // independent learner: practice only, never attached to a school
    const level = (req.body.level || '').trim();
    if (!level) return bad(res, 400, 'Enter your level, e.g. Class 8 or B.Tech CSE');
    const nu = await User.create({ name: name.trim(), email: mail, whatsapp: phone(whatsapp), role, programme: level, institution: 'Independent learner', institutionType: /class/i.test(level) ? 'school' : 'college' });
    sendVerifyLink(nu);
    return res.json({ ok: true });
  }
  let inst;
  if (role === 'institution') {
    if (institutionId) inst = await Institution.findById(institutionId);
    else if (otherName && otherCity) {
      const type = ['school', 'college'].includes(otherType) ? otherType : 'other';
      const uid = key(`${otherName} ${otherCity} other`);
      inst = (await Institution.findOne({ uid })) || (await Institution.create({ name: otherName.trim(), nameKey: key(otherName), uid, type, district: otherCity.trim(), state: (otherState || '').trim() }));
    }
    if (!inst) return bad(res, 400, 'Select your school/college, or choose Other and type its name and city');
    if (inst.claimedBy) return bad(res, 409, 'This school/college is already registered on InnovateYourTest. Ask your principal or admin to add you.');
  } else {
    inst = await Institution.findOne({ _id: institutionId, claimedBy: { $ne: null } });
    if (!inst) return bad(res, 400, 'Choose a school/college that is registered on InnovateYourTest');
    const ns = await User.create({ name: name.trim(), email: mail, whatsapp: phone(whatsapp), role, designation: (req.body.designation || '').trim().slice(0, 60) || 'Teacher',
      erpId: String(Date.now()).slice(-9) + Math.floor(Math.random() * 10), institution: inst.name, institutionId: inst._id, institutionType: inst.type === 'school' ? 'school' : 'college',
      approval: 'pending', permissions: STAFF_DEFAULT });
    sendVerifyLink(ns);
    return res.json({ ok: true, pending: true });
  }
  const u = await User.create({ name: name.trim(), email: mail, whatsapp: phone(whatsapp), role, erpId: String(Date.now()).slice(-9) + Math.floor(Math.random() * 10),
    institution: inst.name, institutionId: inst._id, institutionType: inst.type === 'school' ? 'school' : 'college', approval: 'pending' });
  const ok = await Institution.findOneAndUpdate({ _id: inst._id, claimedBy: null }, { claimedBy: u._id });   // atomic: only one account can own a school
  if (!ok) { await u.deleteOne(); return bad(res, 409, 'This school/college was just registered by someone else.'); }
  sendVerifyLink(u);
  // The platform admin must verify the new school/college before it can log in
  (await User.find({ role: 'superadmin' }).select('_id').lean()).forEach((a) => Notif.create({ user: a._id, title: 'New college waiting for approval', body: `${inst.name} (${u.name}, ${u.email}) wants to join.`, link: '/approvals', kind: 'approval' }).catch(() => {}));
  if (process.env.ADMIN_EMAIL) sendMail(process.env.ADMIN_EMAIL, 'New college waiting for approval', `${inst.name}\nContact: ${u.name}, ${u.email}, +${u.whatsapp}\nApprove or reject in the Approvals page.`).catch(() => {});
  res.json({ ok: true, pending: true });
}));

// Email verification link: sent right after sign-up. Clicking it marks the email as verified.
export const sendVerifyLink = (u) => {
  const t = jwt.sign({ id: u._id, purpose: 'verify-email', email: u.email }, process.env.JWT_SECRET, { expiresIn: '3d' });
  const base = (process.env.SITE_URL || '').replace(/\/$/, '');
  return sendMail(u.email, 'Verify your email - InnovateYourTest', `Hello ${u.name},\n\nPlease confirm your email address by opening this link (valid for 3 days):\n${base}/api/auth/verify-email?token=${t}\n\nIf you did not sign up, ignore this mail.`).catch(() => {});
};
r.get('/verify-email', w(async (req, res) => {
  const base = (process.env.SITE_URL || '').replace(/\/$/, '');
  try {
    const d = jwt.verify(String(req.query.token || ''), process.env.JWT_SECRET);
    if (d.purpose !== 'verify-email') throw new Error();
    await User.updateOne({ _id: d.id, email: d.email }, { emailVerified: true });
    res.redirect(`${base}/login?verified=1`);
  } catch { res.redirect(`${base}/login?verified=0`); }
}));
r.post('/verify-email/resend', auth, w(async (req, res) => { if (req.user.emailVerified) return res.json({ ok: true, already: true }); await sendVerifyLink(req.user); res.json({ ok: true }); }));

const asked = new Map();   // OTP requests per device (IP) and per email, kept for one hour
const hitsOf = (k, now) => { const h = (asked.get(k) || []).filter((t) => now - t < 36e5); h.length ? asked.set(k, h) : asked.delete(k); return h; };
setInterval(() => { const now = Date.now(); for (const k of asked.keys()) hitsOf(k, now); }, 10 * 60000).unref();
r.post('/otp/request', w(async (req, res) => {
  const now = Date.now(), ipK = 'ip:' + req.ip, mailK = 'mail:' + normEmail(req.body?.email);
  const ipHits = hitsOf(ipK, now), mailHits = hitsOf(mailK, now);
  if (ipHits.length >= 120 || mailHits.length >= 10) return bad(res, 429, 'Too many OTP requests. Try again after some time.');
  asked.set(ipK, [...ipHits, now]); asked.set(mailK, [...mailHits, now]);
  const u = await loginUser(req.body);
  if (!u) return bad(res, 404, NOT_FOUND);
  if (staffBlock(u)) return bad(res, 403, staffBlock(u));
  const uid = String(u._id);
  if (await Otp.findOne({ uid, createdAt: { $gt: new Date(Date.now() - 30000) } })) return bad(res, 429, 'Wait 30 seconds before asking for another OTP');
  const code = String(crypto.randomInt(100000, 1000000));
  await Otp.deleteMany({ uid });
  await Otp.create({ uid, hash: hash(code), channel: 'pending', expires: new Date(Date.now() + 5 * 60000) });
  const { sent, hint } = await deliverOtp(u, code);
  if (!sent.length) {   // never pretend: if nothing could be sent, say so (and the OTP is thrown away)
    await Otp.deleteMany({ uid });
    return bad(res, 503, 'We could not send the OTP email right now. Please try again in a few minutes or contact administration.' + contact());
  }
  await Otp.updateOne({ uid }, { channel: sent.join('+') });
  res.json({ ok: true, sent, hint });
}));

r.post('/otp/verify', w(async (req, res) => {
  const u = await loginUser(req.body);
  const o = u && (await Otp.findOne({ uid: String(u._id) }));
  if (!o || o.expires < new Date() || o.tries >= 5) return bad(res, 400, 'OTP expired. Ask for a new one.');
  if (o.hash !== hash(String(req.body.code || ''))) { o.tries++; await o.save(); return bad(res, 400, 'Wrong OTP'); }
  if (staffBlock(u)) return bad(res, 403, staffBlock(u));
  // A correct OTP proves the person owns that email / mobile number
  if (!u.emailVerified) u.emailVerified = true;   // the code was read from the account's email
  await u.save();
  await o.deleteOne();
  res.json({ token: sign(u), user: u });
}));

r.get('/me', auth, (req, res) => res.json(req.user));
export default r;
