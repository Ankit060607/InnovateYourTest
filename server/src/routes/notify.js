// Popup notifications + "test announced" (popup in the app and an email to every student)
import { Router } from 'express';
import mongoose from 'mongoose';
import { User } from '../models/index.js';
import { auth, hasPerm, w } from '../middleware/auth.js';
import { Notif, TestAnn } from '../models/extra.js';
import { sendMail } from '../services/mail.js';
const r = Router();
r.use(auth);

r.get('/unread', w(async (req, res) => res.json(await Notif.find({ user: req.user._id, read: false }).sort('-createdAt').limit(20).lean())));
r.post('/read', w(async (req, res) => {
  const ids = (req.body.ids || []).filter((x) => mongoose.isValidObjectId(x));
  await Notif.updateMany({ user: req.user._id, ...(ids.length ? { _id: { $in: ids } } : {}) }, { read: true });
  res.json({ ok: true });
}));

r.get('/announcements', w(async (req, res) => {
  const f = req.user.role === 'superadmin' ? {} : { institution: req.user.institutionId };
  res.json(await TestAnn.find(f).sort('-createdAt').limit(50).lean());
}));

r.post('/announce-test', w(async (req, res) => {
  if (!req.user.institutionId || !hasPerm(req.user, 'notices.post')) return res.status(403).json({ error: 'You do not have permission to announce tests.' });
  const clean = (s, n) => String(s || '').trim().slice(0, n);
  const title = clean(req.body.title, 120), subject = clean(req.body.subject, 80), when = clean(req.body.when, 60), note = clean(req.body.note, 400);
  if (!title) return res.status(400).json({ error: 'Enter the test name' });
  const students = await User.find({ institutionId: req.user.institutionId, role: 'student' }).select('name email').lean();
  const body = [subject, when && `On ${new Date(when).toString() === 'Invalid Date' ? when : new Date(when).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}`, note].filter(Boolean).join(' · ');
  await Notif.insertMany(students.map((s) => ({ user: s._id, title: `Test: ${title}`, body, link: '/practice', kind: 'test' })));
  await TestAnn.create({ institution: req.user.institutionId, title, subject, when, note, byName: req.user.name, count: students.length });
  const site = process.env.SITE_URL || '';
  (async () => {   // mail goes out in the background so the admin is not kept waiting
    for (const s of students) {
      if (!/^\S+@\S+\.\S+$/.test(s.email || '')) continue;
      try { await sendMail(s.email, `Test announced: ${title}`, `Dear ${s.name},\n\n${req.user.institution} has announced a test.\n\n${title}\n${body}\n\nLog in to see it: ${site}\n\n${req.user.institution}`); } catch { /* one bad address must not stop the rest */ }
    }
  })();
  res.json({ ok: true, count: students.length });
}));
export default r;
