// Paid plans. The platform admin sets the prices; the school/college pays through the PLATFORM admin's Razorpay account.
import { Router } from 'express';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { User } from '../models/index.js';
import { Institution } from '../models/erp.js';
import { Setting, Payment, Notif } from '../models/extra.js';
import { auth, allow, w, bustPlan } from '../middleware/auth.js';
import { sendMail } from '../services/mail.js';
import { enc, dec } from '../services/crypto.js';
const r = Router();
// A plan ends exactly after the months that were bought: 1 month = 1 month, 3 months = 3 months, and so on.
export const addMonths = (from, n) => { const d = new Date(from), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return d; };
const err = (res, s, m) => res.status(s).json({ error: m });
const DUR = [['monthly', 1, '1 Month', 999], ['quarterly', 3, '3 Months', 2699], ['half', 6, '6 Months', 4999], ['yearly', 12, '1 Year', 8999], ['three', 36, '3 Years', 22999], ['five', 60, '5 Years', 34999]];
// instId given = that college's own price if the platform admin set one (Plans and payments > College-wise price), else the common price
const getPlans = async (instId) => {
  const saved = (await Setting.findOne({ key: 'plans' }).lean())?.value || {};
  const own = instId ? ((await Setting.findOne({ key: 'collegePrices' }).lean())?.value || {})[String(instId)] || {} : {};
  return DUR.map(([id, months, label, def]) => ({ id, months, label, price: own[id] ?? saved[id]?.price ?? def, enabled: saved[id]?.enabled ?? true, special: own[id] !== undefined }));
};
// Razorpay keys of the PLATFORM admin: entered in the app (Plans and payments page, stored encrypted) or in server/.env
let rzCache = null;
const loadRz = async () => {
  const v = (await Setting.findOne({ key: 'razorpay' }).lean())?.value;
  try { rzCache = v?.keyId && v?.secret ? { id: v.keyId, secret: dec(v.secret) } : null; } catch { rzCache = null; }
};
const rz = () => rzCache || { id: process.env.RAZORPAY_KEY_ID, secret: process.env.RAZORPAY_KEY_SECRET };
export const paymentsOn = () => !!(rz().id && rz().secret);
export { getPlans, rz };
// How many days before the end the reminder goes out (mail + popup + banner). Change with PLAN_REMIND_DAYS in server/.env
export const REMIND_DAYS = Math.max(1, Number(process.env.PLAN_REMIND_DAYS) || 5);
const okMail = (e) => /^\S+@\S+\.\S+$/.test(e || '');
const labelOf = (months) => DUR.find((d) => d[1] === months)?.[2] || `${months} month${months > 1 ? 's' : ''}`;

// ONE place that switches Paid on (online payment, admin grant, manual switch). Renewing before the end adds time after the current end date.
// planStart = when this running Paid period began (kept while it is extended), planExpiry = when it ends.
export async function activatePlan(Model, id, months, { record } = {}) {
  const cur = await Model.findById(id).select('plan planExpiry planStart').lean(), now = new Date();
  const live = cur?.plan === 'premium' && cur.planExpiry && new Date(cur.planExpiry) > now;
  const end = addMonths(live ? new Date(cur.planExpiry) : now, months);
  await Model.updateOne({ _id: id }, { plan: 'premium', planExpiry: end, planStart: live ? cur.planStart || now : now, expiryMailed: false, expiredNotified: false });
  if (Model === Institution) bustPlan(id);
  // free grants by the platform admin also appear in "Plan history"
  if (record) await Payment.create({ institution: Model === Institution ? id : undefined, scope: Model === Institution ? 'institution' : 'user', user: Model === Institution ? record.by : id, plan: 'grant', months, amount: 0, status: 'paid', paymentId: 'ADMIN', billing: { name: record.note || 'Given by platform admin' }, expiresAt: end, paidAt: now });
  return end;
}

// Popup + mail to whoever owns the plan: the college admin(s) for a college plan, the person for their own plan
async function tell(M, x, kind) {
  const inst = M === Institution;
  const admins = inst ? await User.find({ institutionId: x._id, role: 'institution' }).select('_id email name').lean() : [x];
  const left = Math.max(1, Math.ceil((+new Date(x.planExpiry) - Date.now()) / 864e5)), who = inst ? 'Your college' : 'Your';
  const title = kind === 'soon' ? `Paid plan ends in ${left} day${left > 1 ? 's' : ''}` : 'Paid plan has ended';
  const body = kind === 'soon' ? `${who} Paid plan ends on ${new Date(x.planExpiry).toDateString()}. Renew now so Premium AI questions do not stop.`
    : `${who} Paid plan ended on ${new Date(x.planExpiry).toDateString()}. Premium AI questions are off until you renew. Free practice tests keep working.`;
  await Notif.insertMany(admins.map((a) => ({ user: a._id, title, body, link: '/my-plan', kind: 'plan' })));
  const to = [...new Set([x.email, ...admins.map((a) => a.email)].filter(okMail))];
  const site = process.env.SITE_URL ? `\n\nRenew here: ${process.env.SITE_URL}/my-plan` : '';
  to.forEach((e) => sendMail(e, `InnovateYourTest: ${title}`, `Hello ${x.name || ''},\n\n${body}${site}`).catch(() => {}));
}

// Real-time expiry. Every minute: (1) plans whose date has passed go back to Free and the owner is told once,
// (2) plans ending within REMIND_DAYS get one reminder per end date. The check in middleware/auth.js also works on every request.
export async function expirePlans() {
  const now = new Date(), q = { plan: 'premium', $or: [{ planExpiry: { $lt: now } }, { planExpiry: null }] };
  for (const M of [Institution, User]) {
    const gone = await M.find(q).select('name email planExpiry expiredNotified').lean();
    if (!gone.length) continue;
    await M.updateMany({ ...q, _id: { $in: gone.map((x) => x._id) } }, { plan: 'free' });
    for (const x of gone) {
      if (M === Institution) bustPlan(x._id);
      if (x.planExpiry && !x.expiredNotified) { await M.updateOne({ _id: x._id }, { expiredNotified: true }); tell(M, x, 'ended').catch(() => {}); }
    }
  }
  const soon = new Date(+now + REMIND_DAYS * 864e5);
  for (const M of [Institution, User]) {
    const list = await M.find({ plan: 'premium', planExpiry: { $gt: now, $lt: soon }, expiryMailed: { $ne: true } }).select('name email planExpiry').lean();
    for (const x of list) { await M.updateOne({ _id: x._id }, { expiryMailed: true }); tell(M, x, 'soon').catch(() => {}); }
  }
}
setInterval(() => { if (mongoose.connection.readyState === 1) expirePlans().catch(() => {}); }, 60000).unref();
mongoose.connection.once('open', () => expirePlans().catch(() => {}));
const rzCheck = async (id, secret) => { const x = await fetch('https://api.razorpay.com/v1/orders?count=1', { headers: { Authorization: 'Basic ' + Buffer.from(`${id}:${secret}`).toString('base64') } }); return x.ok; };
mongoose.connection.once('open', () => loadRz().catch(() => {}));

r.get('/razorpay', auth, allow('superadmin'), w(async (req, res) => { const k = rz(); res.json({ connected: !!(k.id && k.secret), keyId: k.id || '', mode: /^rzp_live_/.test(k.id || '') ? 'live' : k.id ? 'test' : '', source: rzCache ? 'app' : k.id ? 'env' : '' }); }));
r.put('/razorpay', auth, allow('superadmin'), w(async (req, res) => {
  const keyId = String(req.body.keyId || '').trim(), secret = String(req.body.keySecret || '').trim();
  if (!/^rzp_(test|live)_\w{6,}$/.test(keyId) || secret.length < 10) return err(res, 400, 'Key ID looks like rzp_live_xxxxxxxx. Copy both keys from Razorpay Dashboard, Account and Settings, API Keys.');
  if (!/^[0-9a-f]{64}$/i.test(process.env.ENC_KEY || '')) return err(res, 400, 'ENC_KEY is missing in server/.env, so the secret cannot be stored safely.');
  if (!(await rzCheck(keyId, secret).catch(() => false))) return err(res, 400, 'Razorpay rejected these keys. Check that Key ID and Secret are from the same mode (test or live).');
  await Setting.findOneAndUpdate({ key: 'razorpay' }, { value: { keyId, secret: enc(secret) } }, { upsert: true });
  await loadRz(); res.json({ ok: true });
}));
r.delete('/razorpay', auth, allow('superadmin'), w(async (req, res) => { await Setting.deleteOne({ key: 'razorpay' }); await loadRz(); res.json({ ok: true }); }));

// optional sign-in: a college admin who is signed in sees the price the platform admin fixed for THAT college
const soft = (req, res, next) => (req.headers.authorization ? auth(req, res, next) : next());
r.get('/plans', soft, w(async (req, res) => res.json({ plans: await getPlans(req.user?.role === 'institution' ? req.user.institutionId : null), payments: paymentsOn() })));

// ---- College-wise price + manual activation (platform admin) ----
r.get('/college-prices', auth, allow('superadmin'), w(async (req, res) => {
  const all = (await Setting.findOne({ key: 'collegePrices' }).lean())?.value || {};
  const ids = Object.keys(all).filter((k) => /^[0-9a-f]{24}$/i.test(k));
  const names = Object.fromEntries((await Institution.find({ _id: { $in: ids } }).select('name plan planExpiry').lean()).map((i) => [String(i._id), i]));
  res.json(ids.map((k) => ({ institutionId: k, name: names[k]?.name || '(deleted)', prices: all[k], plan: names[k]?.plan, planExpiry: names[k]?.planExpiry })));
}));
r.put('/college-prices', auth, allow('superadmin'), w(async (req, res) => {
  const { institutionId, prices = {} } = req.body;
  if (!/^[0-9a-f]{24}$/i.test(String(institutionId)) || !(await Institution.exists({ _id: institutionId }))) return err(res, 400, 'Choose a college');
  const all = (await Setting.findOne({ key: 'collegePrices' }).lean())?.value || {}, mine = {};
  for (const [id] of DUR) { const v = prices[id]; if (v !== '' && v !== null && v !== undefined && Number.isFinite(Number(v))) mine[id] = Math.max(0, Math.round(Number(v))); }
  if (Object.keys(mine).length) all[institutionId] = mine; else delete all[institutionId];
  await Setting.findOneAndUpdate({ key: 'collegePrices' }, { value: all }, { upsert: true });
  res.json({ ok: true, prices: mine });
}));
// Activate (or extend) Paid for a whole college without online payment, e.g. after a bank transfer or a free grant
r.post('/grant', auth, allow('superadmin'), w(async (req, res) => {
  const months = Math.round(Number(req.body.months)), i = await Institution.findById(req.body.institutionId).select('_id').lean();
  if (!i || !(months >= 1 && months <= 120)) return err(res, 400, 'Choose a college and months (1 to 120)');
  res.json({ ok: true, expiry: await activatePlan(Institution, i._id, months, { record: { by: req.user._id, note: 'Given by platform admin' } }) });
}));

r.put('/plans', auth, allow('superadmin'), w(async (req, res) => {
  const out = {};
  for (const [id] of DUR) { const p = req.body.plans?.[id]; if (p) out[id] = { price: Math.max(0, Math.round(Number(p.price) || 0)), enabled: !!p.enabled }; }
  await Setting.findOneAndUpdate({ key: 'plans' }, { value: out }, { upsert: true });
  res.json(await getPlans());
}));

// Everything the "My plan" page, the reminder banner and the Practice page need, for ANY signed-in role.
// A student or staff member of a Paid college is Paid until the college plan ends; a self-bought plan runs in addition (the later end date counts).
r.get('/status', auth, w(async (req, res) => {
  const now = Date.now(), role = req.user.role, instId = req.user.institutionId;
  const [inst, me] = await Promise.all([instId ? Institution.findById(instId).select('name plan planExpiry planStart').lean() : null, User.findById(req.user._id).select('plan planExpiry planStart').lean()]);
  const live = (x) => x?.plan === 'premium' && x.planExpiry && +new Date(x.planExpiry) > now;
  const [cur, by] = [[inst, 'college'], [me, 'you']].filter(([x]) => live(x)).sort((a, b) => +new Date(b[0].planExpiry) - +new Date(a[0].planExpiry))[0] || [];
  const mine = role === 'institution' ? { institution: instId, scope: 'institution' } : { user: req.user._id, scope: 'user' };
  const paidQ = (f) => ({ ...f, status: 'paid' });
  const history = (await Payment.find(paidQ(mine)).sort('-createdAt').limit(20).lean()).map((p) => ({ _id: p._id, label: p.plan === 'grant' ? `${labelOf(p.months)} (given by admin)` : labelOf(p.months), months: p.months, amount: p.amount, paymentId: p.paymentId, at: p.paidAt || p.createdAt, expiresAt: p.expiresAt }));
  const out = { premium: !!cur, by: by || null, collegeName: inst?.name || '', expiry: null, startedAt: null, boughtAt: null, daysLeft: 0, totalDays: 0, remindDays: REMIND_DAYS, expiringSoon: false, expired: false, expiredAt: null, expiredBy: null, canBuy: ['institution', 'learner', 'student'].includes(role), role, history };
  if (cur) {
    const owner = by === 'college' ? { institution: instId, scope: 'institution' } : { user: req.user._id, scope: 'user' };
    const last = await Payment.findOne(paidQ(owner)).sort('-createdAt').lean();
    const end = +new Date(cur.planExpiry), start = cur.planStart || last?.paidAt || last?.createdAt || null;
    Object.assign(out, { expiry: new Date(end), startedAt: start, boughtAt: last?.paidAt || last?.createdAt || start, daysLeft: Math.max(0, Math.ceil((end - now) / 864e5)), totalDays: start ? Math.max(1, Math.ceil((end - +new Date(start)) / 864e5)) : 0 });
    out.expiringSoon = out.daysLeft <= REMIND_DAYS;
  } else {
    // not Paid now: was it Paid before? (plan date in the past) then the app shows "ended, renew"
    const past = [[inst, 'college'], [me, 'you']].filter(([x]) => x?.planExpiry && +new Date(x.planExpiry) <= now).sort((a, b) => +new Date(b[0].planExpiry) - +new Date(a[0].planExpiry))[0];
    if (past) Object.assign(out, { expired: true, expiredAt: past[0].planExpiry, expiredBy: past[1], startedAt: past[0].planStart || null });
  }
  res.json(out);
}));

// A school/college admin buys for the whole college. A student or self learner can also buy for themselves.
r.post('/order', auth, allow('institution', 'learner', 'student'), w(async (req, res) => {
  const { planId, billing = {} } = req.body, p = (await getPlans(req.user.role === 'institution' ? req.user.institutionId : null)).find((x) => x.id === planId && x.enabled && x.price > 0);
  if (!p) return err(res, 400, 'This plan is not available');
  const { id, secret } = rz();
  if (!id || !secret) return err(res, 400, 'Online payment is not set up by the platform admin yet');
  if (!billing.name || !/^\S+@\S+\.\S+$/.test(billing.email || '') || String(billing.phone || '').replace(/\D/g, '').length < 10) return err(res, 400, 'Enter name, valid email and phone number');
  const amount = p.price * 100;
  const o = await (await fetch('https://api.razorpay.com/v1/orders', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + Buffer.from(`${id}:${secret}`).toString('base64') },
    body: JSON.stringify({ amount, currency: 'INR', receipt: 'plan_' + Date.now(), notes: { buyer: req.user.name, plan: p.id } }) })).json();
  if (!o.id) return err(res, 502, o.error?.description || 'Razorpay could not create the order');
  await Payment.create({ institution: req.user.role === 'institution' ? req.user.institutionId : undefined, scope: req.user.role === 'institution' ? 'institution' : 'user', user: req.user._id, plan: p.id, months: p.months, amount: p.price, orderId: o.id, billing: { name: billing.name, email: billing.email, phone: billing.phone, gst: billing.gst || '' } });
  res.json({ orderId: o.id, amount, currency: 'INR', keyId: id, label: p.label });
}));

// Marks one plan payment as paid and switches the plan on. Used by the browser check (/verify) AND the Razorpay webhook,
// whichever arrives first. The "claim" is one atomic update, so the months can never be added twice.
export async function settlePlanPayment(pay, paymentId) {
  const claimed = await Payment.findOneAndUpdate({ _id: pay._id, status: { $ne: 'paid' } }, { status: 'paid', paymentId, paidAt: new Date() }, { new: true });
  if (!claimed) return null;
  const forInst = pay.scope === 'institution' && pay.institution;
  const end = await activatePlan(forInst ? Institution : User, forInst ? pay.institution : pay.user, pay.months);
  await Payment.updateOne({ _id: pay._id }, { expiresAt: end });
  const who = (await User.findById(pay.user).select('name institution').lean()) || {};
  sendMail(pay.billing?.email, 'Payment received - InnovateYourTest Paid plan', `Hello ${pay.billing?.name || ''},\n\nThank you. Your Paid plan is active until ${end.toDateString()}.\nAmount: Rs ${pay.amount}\nPayment ID: ${paymentId}`).catch(() => {});
  if (process.env.ADMIN_EMAIL) sendMail(process.env.ADMIN_EMAIL, 'New paid plan', `${who.institution || who.name || pay.billing?.name} paid Rs ${pay.amount} for ${pay.months} month(s). Payment ID ${paymentId}`).catch(() => {});
  return end;
}

r.post('/verify', auth, allow('institution', 'learner', 'student'), w(async (req, res) => {
  const { orderId, paymentId, signature } = req.body;
  const pay = await Payment.findOne({ orderId: String(orderId), user: req.user._id });
  if (!pay) return err(res, 404, 'Order not found');
  if (pay.status === 'paid') return res.json({ ok: true, expiry: pay.expiresAt });
  const good = crypto.createHmac('sha256', rz().secret || '').update(`${orderId}|${paymentId}`).digest('hex');
  if (good.length !== String(signature).length || !crypto.timingSafeEqual(Buffer.from(good), Buffer.from(String(signature)))) return err(res, 400, 'Payment could not be verified');
  const end = await settlePlanPayment(pay, String(paymentId));
  // end = null means the webhook (or a second tab) already switched the plan on: that is fine
  res.json({ ok: true, expiry: end || (await Payment.findById(pay._id).select('expiresAt').lean())?.expiresAt });
}));

r.get('/payments', auth, allow('superadmin'), w(async (req, res) => {
  const rows = await Payment.find({ status: 'paid' }).sort('-createdAt').limit(300).lean();
  const ins = Object.fromEntries((await Institution.find({ _id: { $in: rows.map((x) => x.institution) } }).select('name').lean()).map((i) => [String(i._id), i.name]));
  res.json(rows.map((p) => ({ _id: p._id, institution: ins[String(p.institution)] || `${p.billing?.name || 'Student / learner'} (own plan)`, plan: p.plan, months: p.months, amount: p.amount, paymentId: p.paymentId, expiresAt: p.expiresAt, at: p.createdAt, billing: p.billing })));
}));
export default r;
