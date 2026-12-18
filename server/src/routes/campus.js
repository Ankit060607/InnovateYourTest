// Features taken from school websites: notice board (notices, news, downloads), events calendar,
// homework, and online admission enquiries. Students read; admin and staff (with permission) post;
// the platform admin sees every institution.
import { Router } from 'express';
import { Institution, ClassRoom, Notice, Event, Homework, Enquiry } from '../models/erp.js';
import { auth, can, canOrSuper, scopeInst, w } from '../middleware/auth.js';
const r = Router();
const err = (res, s, m) => res.status(s).json({ error: m });
const str = (v, n) => String(v ?? '').trim().slice(0, n);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
export const CATEGORIES = ['Notice', 'News', 'Circular', 'Download', 'Result', 'Achievement', 'Admission', 'Vacancy'];

// ---------- public: admission enquiry (no login) ----------
const recent = new Map();   // simple per-IP throttle: 5 enquiries an hour
r.post('/enquiry', w(async (req, res) => {
  const ip = req.ip, now = Date.now(), hits = (recent.get(ip) || []).filter((t) => now - t < 36e5);
  if (hits.length >= 5) return err(res, 429, 'Too many enquiries from this device. Please try again later.');
  const { institutionId, studentName, parentName, phone, email, classApplying, message } = req.body;
  const digits = String(phone || '').replace(/\D/g, '');
  if (!studentName?.trim() || !parentName?.trim() || digits.length < 10) return err(res, 400, 'Enter the student name, parent name and a 10 digit phone number');
  const inst = await Institution.findOne({ _id: institutionId, claimedBy: { $ne: null } });
  if (!inst) return err(res, 400, 'Choose a school or college registered on InnovateYourTest');
  await Enquiry.create({ institution: inst._id, studentName: str(studentName, 80), parentName: str(parentName, 80), phone: digits.slice(-12), email: str(email, 120), classApplying: str(classApplying, 40), message: str(message, 500) });
  recent.set(ip, [...hits, now]);
  res.json({ ok: true });
}));

r.use(auth);
const media = (req) => { const id = scopeInst(req); return id ? { institution: id } : {}; };   // students: own institution
const names = async (rows) => {
  const ins = await Institution.find({ _id: { $in: rows.map((x) => x.institution) } }).select('name').lean(), m = Object.fromEntries(ins.map((i) => [String(i._id), i.name]));
  return rows.map((x) => ({ ...x, institutionName: m[String(x.institution)] }));
};
// A student, staff member or admin can only touch their own institution. Platform admin can read all and delete.
const own = (req) => (req.user.role === 'superadmin' ? {} : { institution: req.user.institutionId });
const noLearner = (req, res, next) => (req.user.institutionId || req.user.role === 'superadmin' ? next() : err(res, 403, 'This is for school and college accounts'));
r.use(noLearner);

// ---------- notices ----------
r.get('/notices', w(async (req, res) => res.json(await names(await Notice.find(media(req)).sort('-pinned -createdAt').limit(100).lean()))));
r.post('/notices', can('notices.post'), w(async (req, res) => {
  const { title, body, category, link, pinned } = req.body;
  if (!title?.trim()) return err(res, 400, 'Enter a title');
  if (link && !/^https?:\/\//i.test(link)) return err(res, 400, 'The link must start with http:// or https://');
  res.json(await Notice.create({ institution: req.user.institutionId, title: str(title, 120), body: str(body, 2000), category: CATEGORIES.includes(category) ? category : 'Notice', link: str(link, 300), pinned: !!pinned, postedBy: req.user._id, postedByName: req.user.name }));
}));
r.delete('/notices/:id', canOrSuper('notices.post'), w(async (req, res) => (await Notice.findOneAndDelete({ _id: req.params.id, ...own(req) })) ? res.json({ ok: true }) : err(res, 404, 'Not found')));

// ---------- events ----------
r.get('/events', w(async (req, res) => res.json(await names(await Event.find(media(req)).sort('date').limit(200).lean()))));
r.post('/events', can('notices.post'), w(async (req, res) => {
  const { title, description, date, endDate, place } = req.body;
  if (!title?.trim() || !DATE.test(date || '')) return err(res, 400, 'Enter an event name and date');
  if (endDate && (!DATE.test(endDate) || endDate < date)) return err(res, 400, 'The end date must be on or after the start date');
  res.json(await Event.create({ institution: req.user.institutionId, title: str(title, 120), description: str(description, 1000), date, endDate: endDate || undefined, place: str(place, 120), postedBy: req.user._id, postedByName: req.user.name }));
}));
r.delete('/events/:id', canOrSuper('notices.post'), w(async (req, res) => (await Event.findOneAndDelete({ _id: req.params.id, ...own(req) })) ? res.json({ ok: true }) : err(res, 404, 'Not found')));

// ---------- homework ----------
r.get('/homework', w(async (req, res) => {
  const f = { ...media(req), ...(req.user.role === 'student' ? { classId: req.user.classId } : req.query.classId ? { classId: req.query.classId } : {}) };
  res.json(await names(await Homework.find(f).sort('-createdAt').limit(100).lean()));
}));
r.post('/homework', can('homework.post'), w(async (req, res) => {
  const { classId, subject, title, details, dueDate } = req.body;
  const c = await ClassRoom.findOne({ _id: classId, institution: req.user.institutionId });
  if (!c || !title?.trim()) return err(res, 400, 'Choose a class and enter the homework title');
  if (dueDate && !DATE.test(dueDate)) return err(res, 400, 'Check the due date');
  res.json(await Homework.create({ institution: req.user.institutionId, classId: c._id, className: c.name, subject: str(subject, 60), title: str(title, 120), details: str(details, 2000), dueDate: dueDate || undefined, postedBy: req.user._id, postedByName: req.user.name }));
}));
r.delete('/homework/:id', canOrSuper('homework.post'), w(async (req, res) => (await Homework.findOneAndDelete({ _id: req.params.id, ...own(req) })) ? res.json({ ok: true }) : err(res, 404, 'Not found')));

// ---------- admission enquiries (admin, staff with permission, platform admin) ----------
r.get('/enquiries', canOrSuper('enquiries.manage'), w(async (req, res) => res.json(await names(await Enquiry.find(media(req)).sort('-createdAt').limit(300).lean()))));
r.patch('/enquiries/:id', can('enquiries.manage'), w(async (req, res) => {
  if (!['new', 'contacted', 'closed'].includes(req.body.status)) return err(res, 400, 'Choose a status');
  const e = await Enquiry.findOneAndUpdate({ _id: req.params.id, institution: req.user.institutionId }, { status: req.body.status }, { new: true });
  e ? res.json(e) : err(res, 404, 'Not found');
}));
export default r;
