// Teams-style chat: student <-> college admin, student <-> college staff, student <-> student, groups, video meetings (Jitsi).
// Chat history is NOT visible to the college. Only the platform admin, through the chat vault (see bottom of file).
import { Router } from 'express';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { User } from '../models/index.js';
import { auth, allow, w } from '../middleware/auth.js';
import { Conv, Msg, Notif } from '../models/extra.js';
const r = Router();
r.use(auth);
const oid = (x) => mongoose.isValidObjectId(x);
const err = (res, s, m) => res.status(s).json({ error: m });
const OK = ['student', 'staff', 'institution', 'faculty', 'hod', 'placement', 'iqac', 'admin'];
// Same college, or platform admin <-> college admin
const same = (a, b) => (a.role === 'superadmin' ? b.role === 'institution' : b.role === 'superadmin' ? a.role === 'institution' : !!a.institutionId && String(a.institutionId) === String(b.institutionId));

r.get('/contacts', w(async (req, res) => {
  const u = req.user;
  let f;
  if (u.role === 'superadmin') f = { role: 'institution' };
  else if (u.institutionId) f = { institutionId: u.institutionId, role: { $in: OK } };
  else return res.json([]);
  f._id = { $ne: u._id }; f.approval = { $nin: ['pending', 'rejected'] };
  const rows = await User.find(f).select('name role designation programme rollNo').sort('role name').limit(3000).lean();
  if (u.role === 'institution') rows.push(...(await User.find({ role: 'superadmin' }).select('name role').lean()));
  res.json(rows);
}));

r.get('/conversations', w(async (req, res) => {
  const me = String(req.user._id);
  const cs = await Conv.find({ members: req.user._id }).sort('-lastAt').limit(200).lean();
  const ids = [...new Set(cs.flatMap((c) => c.members.map(String)))];
  const nm = Object.fromEntries((await User.find({ _id: { $in: ids } }).select('name role designation').lean()).map((x) => [String(x._id), x]));
  res.json(cs.map((c) => {
    const o = c.kind === 'direct' ? nm[c.members.map(String).find((x) => x !== me)] : null;
    return { _id: c._id, kind: c.kind, name: c.kind === 'group' ? c.name : o?.name || 'Unknown', sub: o ? (o.role === 'staff' ? o.designation : o.role) : `${c.members.length} members`,
      lastText: c.lastText, lastAt: c.lastAt, unread: !!c.lastText && String(c.lastSender) !== me && (!c.reads?.[me] || new Date(c.reads[me]) < new Date(c.lastAt)) };
  }));
}));

r.post('/direct', w(async (req, res) => {
  const { userId } = req.body;
  if (!oid(userId) || String(userId) === String(req.user._id)) return err(res, 400, 'Choose a person');
  const b = await User.findById(userId).select('role institutionId').lean();
  if (!b || !same(req.user, b)) return err(res, 403, 'You can chat only with people of your own college');
  const pair = [String(req.user._id), String(userId)].sort().join('_');
  const c = (await Conv.findOne({ pair })) || (await Conv.create({ kind: 'direct', pair, members: [req.user._id, userId], institution: req.user.institutionId || b.institutionId, createdBy: req.user._id }));
  res.json({ _id: c._id });
}));

r.post('/group', w(async (req, res) => {
  const name = String(req.body.name || '').trim().slice(0, 60);
  if (!name) return err(res, 400, 'Give the group a name');
  const ids = [...new Set((req.body.members || []).filter(oid).map(String))].slice(0, 500);
  const ok = (await User.find({ _id: { $in: ids } }).select('role institutionId').lean()).filter((b) => same(req.user, b));
  if (!ok.length) return err(res, 400, 'Add at least one person');
  const c = await Conv.create({ kind: 'group', name, members: [req.user._id, ...ok.map((x) => x._id)], institution: req.user.institutionId, createdBy: req.user._id });
  res.json({ _id: c._id });
}));

const mine = (req) => (oid(req.params.id) ? Conv.findOne({ _id: req.params.id, members: req.user._id }) : null);

r.get('/:id/messages', w(async (req, res) => {
  const c = await mine(req);
  if (!c) return err(res, 404, 'Chat not found');
  const after = req.query.after && !isNaN(new Date(req.query.after)) ? new Date(req.query.after) : null;
  const rows = after ? await Msg.find({ conv: c._id, createdAt: { $gt: after } }).sort('createdAt').limit(300).lean() : (await Msg.find({ conv: c._id }).sort('-createdAt').limit(150).lean()).reverse();
  Conv.updateOne({ _id: c._id }, { $set: { ['reads.' + req.user._id]: new Date() } }).exec();
  Notif.updateMany({ user: req.user._id, kind: 'chat', ref: String(c._id), read: false }, { read: true }).exec();
  res.json(rows);
}));

const post = async (req, c, text, kind = 'text', link) => {
  const m = await Msg.create({ conv: c._id, institution: c.institution, sender: req.user._id, senderName: req.user.name, text, kind, link });
  await Conv.updateOne({ _id: c._id }, { $set: { lastText: text.slice(0, 80), lastAt: m.createdAt, lastSender: req.user._id, ['reads.' + req.user._id]: m.createdAt } });
  const others = c.members.filter((x) => String(x) !== String(req.user._id)).slice(0, 500);
  const title = `New message from ${req.user.name}${c.kind === 'group' ? ' in ' + c.name : ''}`;
  await Promise.all(others.map((user) => Notif.updateOne({ user, kind: 'chat', ref: String(c._id), read: false }, { $set: { title, body: text.slice(0, 80), link: '/chat' } }, { upsert: true }).catch(() => {})));
  return m;
};
r.post('/:id/messages', w(async (req, res) => {
  const c = await mine(req), text = String(req.body.text || '').trim().slice(0, 2000);
  if (!c) return err(res, 404, 'Chat not found');
  if (!text) return err(res, 400, 'Type a message');
  res.json(await post(req, c, text));
}));

// Video meeting: a Jitsi room is created, a "Join" message is posted and the others get a popup
r.post('/:id/meeting', w(async (req, res) => {
  const c = await mine(req);
  if (!c) return err(res, 404, 'Chat not found');
  const link = `https://${process.env.JITSI_DOMAIN || 'meet.jit.si'}/IYT-${String(c._id).slice(-6)}-${crypto.randomBytes(4).toString('hex')}`;
  const m = await post(req, c, `${req.user.name} started a video meeting`, 'meeting', link);
  await Notif.insertMany(c.members.filter((x) => String(x) !== String(req.user._id)).slice(0, 500).map((user) => ({ user, title: 'Meeting started', body: `${req.user.name} started a video meeting${c.kind === 'group' ? ' in ' + c.name : ''}. Open Chat to join.`, link: '/chat', kind: 'meeting' })));
  res.json(m);
}));

// ---- Chat vault: ONLY the platform admin can read chats, and only after the fixed vault ID + password ----
// The college/school admin can NOT see any chat history. There is no "forgot / reset" option anywhere in the app.
// Set the vault once: either CHAT_VAULT_ID + CHAT_VAULT_PASSWORD in server/.env (best), or the one-time setup screen (platform admin).
import jwt from 'jsonwebtoken';
import { Setting } from '../models/extra.js';
const sup = allow('superadmin');
const hash = (pw, salt) => crypto.scryptSync(String(pw), salt, 64).toString('hex');
const same2 = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const envVault = () => (process.env.CHAT_VAULT_ID && process.env.CHAT_VAULT_PASSWORD ? { id: process.env.CHAT_VAULT_ID, pw: process.env.CHAT_VAULT_PASSWORD } : null);
const saved = async () => (await Setting.findOne({ key: 'chatVault' }).lean())?.value || null;
const tries = new Map();   // per user: failed attempts -> lock for 15 minutes after 5 wrong tries
const vaultOk = (req, res, next) => {
  try { const d = jwt.verify(String(req.headers['x-vault-token'] || ''), process.env.JWT_SECRET); if (d.vault && d.uid === String(req.user._id)) return next(); } catch { /* fall through */ }
  res.status(403).json({ error: 'Chat vault is locked. Enter the vault ID and password.', vault: 'locked' });
};
r.get('/vault/status', sup, w(async (req, res) => res.json({ configured: !!(envVault() || (await saved())), fromEnv: !!envVault() })));
// One-time setup. After this, nobody (not even the platform admin) can change it from the app.
r.post('/vault/setup', sup, w(async (req, res) => {
  if (envVault() || (await saved())) return err(res, 403, 'The vault is already set. It cannot be changed from the app.');
  const id = String(req.body.id || '').trim(), pw = String(req.body.password || '');
  if (id.length < 6 || pw.length < 10) return err(res, 400, 'Vault ID needs 6+ characters and password 10+ characters');
  const salt = crypto.randomBytes(16).toString('hex');
  try { await Setting.create({ key: 'chatVault', value: { id, salt, hash: hash(pw, salt) } }); } catch { return err(res, 403, 'The vault is already set.'); }
  res.json({ ok: true });
}));
r.post('/vault/login', sup, w(async (req, res) => {
  const k = String(req.user._id), t = tries.get(k) || { n: 0, until: 0 };
  if (t.until > Date.now()) return err(res, 429, 'Too many wrong tries. Try again after 15 minutes.');
  const id = String(req.body.id || '').trim(), pw = String(req.body.password || '');
  let ok = false;
  const ev = envVault();
  if (ev) ok = same2(id, ev.id) && same2(pw, ev.pw);
  else { const s = await saved(); if (!s) return err(res, 400, 'Vault is not set up yet'); ok = same2(id, s.id) && same2(hash(pw, s.salt), s.hash); }
  if (!ok) { t.n++; if (t.n >= 5) { t.until = Date.now() + 15 * 60000; t.n = 0; } tries.set(k, t); return err(res, 401, 'Wrong vault ID or password'); }
  tries.delete(k);
  res.json({ token: jwt.sign({ vault: true, uid: k }, process.env.JWT_SECRET, { expiresIn: '30m' }), minutes: 30 });
}));
const scope = (req) => (oid(req.query.institutionId) ? { institution: req.query.institutionId } : {});
r.get('/audit/conversations', sup, vaultOk, w(async (req, res) => {
  const cs = await Conv.find(scope(req)).sort('-lastAt').limit(1000).lean();
  const nm = Object.fromEntries((await User.find({ _id: { $in: [...new Set(cs.flatMap((c) => c.members.map(String)))] } }).select('name role').lean()).map((x) => [String(x._id), x.name]));
  res.json(cs.map((c) => ({ _id: c._id, kind: c.kind, name: c.name, people: c.members.map((m) => nm[String(m)] || '?'), lastText: c.lastText, lastAt: c.lastAt })));
}));
r.get('/audit/:id/messages', sup, vaultOk, w(async (req, res) => {
  const c = oid(req.params.id) && (await Conv.findOne({ _id: req.params.id, ...scope(req) }).lean());
  if (!c) return err(res, 404, 'Chat not found');
  res.json(await Msg.find({ conv: c._id }).sort('createdAt').limit(3000).lean());
}));
export default r;
