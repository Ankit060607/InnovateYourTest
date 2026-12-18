// Public website data (no login): live numbers, a public page for every school, and the "book a demo" form.
import { Router } from 'express';
import { User, Question, Attempt } from '../models/index.js';
import { Institution, ClassRoom, Notice, Event, Lead } from '../models/erp.js';
import { auth, allow, w } from '../middleware/auth.js';
import { LEVELS } from '../data/curriculum.js';
const r = Router();
const err = (res, s, m) => res.status(s).json({ error: m });
const str = (v, n) => String(v ?? '').trim().slice(0, n);
const today = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);

let cache = { at: 0, v: null };
r.get('/stats', w(async (req, res) => {
  if (Date.now() - cache.at > 60000) {
    const [schools, students, tests, questions] = await Promise.all([Institution.countDocuments({ claimedBy: { $ne: null } }), User.countDocuments({ role: { $in: ['student', 'learner'] } }),
      Attempt.countDocuments({ completed: true }), Question.countDocuments({ status: 'approved' })]);
    const chapters = Object.values(LEVELS).reduce((t, subs) => t + Object.values(subs).reduce((a, c) => a + c.length, 0), 0);
    cache = { at: Date.now(), v: { schools, students, tests, questions, chapters } };
  }
  res.json(cache.v);
}));

// The public page of one school: notices, news, downloads, results and upcoming events
r.get('/school/:id', w(async (req, res) => {
  const inst = await Institution.findOne({ _id: req.params.id, claimedBy: { $ne: null } }).select('name type state district verified').lean();
  if (!inst) return err(res, 404, 'School not found');
  const [notices, events, classes] = await Promise.all([
    Notice.find({ institution: inst._id }).sort('-pinned -createdAt').limit(40).select('title body category link pinned createdAt').lean(),
    Event.find({ institution: inst._id, $or: [{ endDate: { $gte: today() } }, { endDate: null, date: { $gte: today() } }] }).sort('date').limit(20).select('title description date endDate place').lean(),
    ClassRoom.countDocuments({ institution: inst._id })]);
  res.json({ ...inst, notices, events, classes });
}));

const recent = new Map();   // 5 requests an hour per device
r.post('/contact', w(async (req, res) => {
  const now = Date.now(), hits = (recent.get(req.ip) || []).filter((t) => now - t < 36e5);
  if (hits.length >= 5) return err(res, 429, 'Too many requests from this device. Please try again later.');
  const { name, phone, email, org, role, message } = req.body, digits = String(phone || '').replace(/\D/g, '');
  if (!str(name, 80) || digits.length < 10) return err(res, 400, 'Enter your name and a 10 digit phone number');
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return err(res, 400, 'Check your email address');
  await Lead.create({ name: str(name, 80), phone: digits.slice(-12), email: str(email, 120), org: str(org, 120), role: str(role, 40), message: str(message, 600) });
  recent.set(req.ip, [...hits, now]);
  res.json({ ok: true });
}));

// Platform admin: demo requests
r.get('/leads', auth, allow('superadmin'), w(async (req, res) => res.json(await Lead.find().sort('-createdAt').limit(300).lean())));
r.patch('/leads/:id', auth, allow('superadmin'), w(async (req, res) => {
  if (!['new', 'contacted', 'closed'].includes(req.body.status)) return err(res, 400, 'Choose a status');
  res.json(await Lead.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true }));
}));
export default r;
