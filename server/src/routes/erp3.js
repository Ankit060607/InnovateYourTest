// Marksheets (FA1, FA2, Mid Term, FA3, FA4, End Term), bulk marks upload, and the platform-admin views.
import { Router } from 'express';
import { User, Attempt, Question } from '../models/index.js';
import { ClassRoom, Result, Institution } from '../models/erp.js';
import { auth, allow, can, w } from '../middleware/auth.js';
import { LEVELS, EXAMS } from '../data/curriculum.js';
import { levelOf } from './tests.js';
import { activatePlan } from './billing.js';
const r = Router();
r.use(auth);
const sa = allow('superadmin');
const iid = (req) => req.user.institutionId;
const err = (res, s, m) => res.status(s).json({ error: m });
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);
export const gradeOf = (p) => (p >= 90 ? 'A+' : p >= 80 ? 'A' : p >= 70 ? 'B+' : p >= 60 ? 'B' : p >= 50 ? 'C' : p >= 33 ? 'D' : 'F');

// Builds one marksheet from a student's Result rows
function sheetFor(student, results) {
  const bySub = {};
  for (const x of results) {
    const s = (bySub[x.subject] ||= { subject: x.subject, exams: {}, total: 0, max: 0 });
    s.exams[x.exam] = { marks: x.marks, max: x.max };
    s.total += x.marks; s.max += x.max;
  }
  const subjects = Object.values(bySub).map((s) => ({ ...s, percent: pct(s.total, s.max), grade: gradeOf(pct(s.total, s.max)) })).sort((a, b) => a.subject.localeCompare(b.subject));
  const total = subjects.reduce((t, s) => t + s.total, 0), max = subjects.reduce((t, s) => t + s.max, 0);
  const examsUsed = EXAMS.filter((e) => subjects.some((s) => s.exams[e]));
  const examTotals = Object.fromEntries(examsUsed.map((e) => { const m = subjects.reduce((t, s) => t + (s.exams[e]?.marks || 0), 0), x = subjects.reduce((t, s) => t + (s.exams[e]?.max || 0), 0); return [e, { marks: m, max: x, percent: pct(m, x) }]; }));
  return {
    student: { _id: student._id, name: student.name, rollNo: student.rollNo, erpId: student.erpId, programme: student.programme, institution: student.institution, email: student.email },
    exams: examsUsed, subjects, examTotals, total, max, percent: pct(total, max), grade: gradeOf(pct(total, max)),
    result: !subjects.length ? '–' : subjects.some((s) => s.percent < 33) ? 'NEEDS IMPROVEMENT' : 'PASS',
  };
}
async function sheetsForStudents(students) {
  const rs = await Result.find({ student: { $in: students.map((s) => s._id) } }).lean();
  const by = {};
  rs.forEach((x) => (by[x.student] ||= []).push(x));
  const sheets = students.map((s) => sheetFor(s, by[s._id] || []));
  const ranked = [...sheets].filter((s) => s.max).sort((a, b) => b.percent - a.percent);
  ranked.forEach((s, i) => { s.rank = i > 0 && ranked[i - 1].percent === s.percent ? ranked[i - 1].rank : i + 1; s.classSize = ranked.length; });
  return sheets;
}

// ---------- student ----------
r.get('/marksheet/me', w(async (req, res) => {
  const mates = req.user.classId ? await User.find({ classId: req.user.classId, role: 'student' }) : [req.user];
  const all = await sheetsForStudents(mates);
  const mine = all.find((s) => String(s.student._id) === String(req.user._id)) || sheetFor(req.user, []);
  const inst = req.user.institutionId ? await Institution.findById(req.user.institutionId).select('name district state') : null;
  res.json({ ...mine, institutionInfo: inst });
}));

// ---------- institution ----------
r.get('/exams', (req, res) => res.json(EXAMS));
r.get('/subjects', can('marks.enter'), w(async (req, res) => {
  const c = await ClassRoom.findOne({ _id: req.query.classId, institution: iid(req) });
  if (!c) return res.json([]);
  const lv = /class\s*(\d{1,2})/i.exec(c.name) ? `Class ${/class\s*(\d{1,2})/i.exec(c.name)[1]}` : Object.keys(LEVELS).find((k) => c.name.toLowerCase().startsWith(k.toLowerCase()));
  const own = await Result.distinct('subject', { institution: iid(req), student: { $in: (await User.find({ classId: c._id }).select('_id')).map((u) => u._id) } });
  res.json([...new Set([...(lv ? Object.keys(LEVELS[lv]) : []), ...own])]);
}));
r.get('/results/grid', can('marks.enter'), w(async (req, res) => {
  const { classId, exam, subject } = req.query;
  const sts = await User.find({ institutionId: iid(req), role: 'student', classId }).select('name rollNo').sort('rollNo name');
  const rs = await Result.find({ institution: iid(req), exam, subject, student: { $in: sts.map((s) => s._id) } });
  const m = Object.fromEntries(rs.map((x) => [String(x.student), x]));
  res.json({ max: rs[0]?.max || '', rows: sts.map((s) => ({ studentId: s._id, name: s.name, rollNo: s.rollNo, marks: m[String(s._id)]?.marks ?? '' })) });
}));
r.patch('/students/:id', can('students.edit'), w(async (req, res) => {
  const u = await User.findOneAndUpdate({ _id: req.params.id, institutionId: iid(req), role: 'student' }, { rollNo: String(req.body.rollNo || '').trim().slice(0, 20) }, { new: true }).select('name rollNo');
  u ? res.json(u) : err(res, 404, 'Student not found');
}));
// CSV upload: rows = [{ rollNo | email, subject, marks, max }]  (exam chosen once from the dropdown)
r.post('/results/bulk', can('marks.enter'), w(async (req, res) => {
  const { exam, rows = [] } = req.body;
  if (!EXAMS.includes(exam)) return err(res, 400, 'Choose an exam from the list');
  const sts = await User.find({ institutionId: iid(req), role: 'student' }).select('email rollNo');
  const byRoll = Object.fromEntries(sts.filter((s) => s.rollNo).map((s) => [s.rollNo.toLowerCase(), s._id]));
  const byMail = Object.fromEntries(sts.map((s) => [s.email.toLowerCase(), s._id]));
  let saved = 0; const skipped = [];
  for (const [i, x] of rows.entries()) {
    const sid = byRoll[String(x.rollNo || '').toLowerCase()] || byMail[String(x.email || '').toLowerCase()];
    const marks = Number(x.marks), max = Number(x.max);
    if (!sid || !x.subject || !Number.isFinite(marks) || !(max > 0) || marks < 0 || marks > max) { skipped.push(i + 2); continue; }
    await Result.findOneAndUpdate({ student: sid, exam, subject: String(x.subject).trim() }, { institution: iid(req), marks, max }, { upsert: true });
    saved++;
  }
  res.json({ saved, skippedRows: skipped.slice(0, 30), skipped: skipped.length });
}));
r.get('/marksheet/class/:classId', can('marksheets.view'), w(async (req, res) => {
  const sts = await User.find({ institutionId: iid(req), role: 'student', classId: req.params.classId }).sort('rollNo name');
  res.json(await sheetsForStudents(sts));
}));

// ---------- platform admin: sees everything ----------
r.get('/admin/users', sa, w(async (req, res) => {
  const f = {};
  if (req.query.role) f.role = req.query.role;
  if (req.query.institutionId) f.institutionId = req.query.institutionId;
  if (req.query.q) f.$or = ['name', 'email', 'rollNo', 'institution'].map((k) => ({ [k]: { $regex: String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } }));
  const [rows, total] = await Promise.all([User.find(f).select('name email whatsapp role programme institution rollNo erpId lastActive createdAt plan').sort('-createdAt').limit(200), User.countDocuments(f)]);
  res.json({ total, rows });
}));
r.patch('/admin/users/:id', sa, w(async (req, res) => {   // manual Paid for N months (default 1), or back to Free
  const prem = req.body.plan === 'premium', months = Math.min(60, Math.max(1, Number(req.body.months) || 1));
  if (prem) await activatePlan(User, req.params.id, months, { record: { by: req.user._id, note: 'Added by platform admin' } });
  else await User.updateOne({ _id: req.params.id }, { plan: 'free', planExpiry: null, planStart: null });
  res.json(await User.findById(req.params.id).select('name plan planExpiry'));
}));
r.get('/admin/marksheet/:studentId', sa, w(async (req, res) => {
  const s = await User.findById(req.params.studentId);
  if (!s) return err(res, 404, 'Student not found');
  const mates = s.classId ? await User.find({ classId: s.classId, role: 'student' }) : [s];
  const sheet = (await sheetsForStudents(mates)).find((x) => String(x.student._id) === String(s._id));
  res.json({ ...sheet, institutionInfo: s.institutionId ? await Institution.findById(s.institutionId).select('name district state') : null });
}));
r.get('/admin/attempts', sa, w(async (req, res) => {
  const list = await Attempt.find({ completed: true }).sort('-createdAt').limit(100).populate('student', 'name institution programme role').lean();
  res.json(list.map((a) => ({ _id: a._id, name: a.student?.name, role: a.student?.role, institution: a.student?.institution, level: a.level, subject: a.skill, chapter: a.chapter, score: a.score, questions: a.questions.length, at: a.createdAt })));
}));
r.get('/admin/overview', sa, w(async (req, res) => {
  const [tests, avg, qs, bySubject] = await Promise.all([
    Attempt.countDocuments({ completed: true }), Attempt.aggregate([{ $match: { completed: true } }, { $group: { _id: null, a: { $avg: '$score' } } }]),
    Question.countDocuments(), Attempt.aggregate([{ $match: { completed: true } }, { $group: { _id: { level: '$level', subject: '$skill' }, n: { $sum: 1 }, avg: { $avg: '$score' } } }, { $sort: { n: -1 } }, { $limit: 12 }]),
  ]);
  res.json({ tests, avgScore: Math.round(avg[0]?.a || 0), questions: qs, bySubject: bySubject.map((x) => ({ level: x._id.level, subject: x._id.subject, tests: x.n, avg: Math.round(x.avg) })) });
}));
export default r;
