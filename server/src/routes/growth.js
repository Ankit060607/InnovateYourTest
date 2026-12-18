// Engagement (streak, points, badges, leaderboards, daily question), analysis (weak areas, progress, flashcards),
// timetable, reports, weekly parent summaries and the school modules (library, transport, assets, PTM, leave, payslips).
import { Router } from 'express';
import mongoose from 'mongoose';
import { User, Question, Attempt, Audit } from '../models/index.js';
import { Institution, ClassRoom, Attendance, Result, Invoice } from '../models/erp.js';
import { Stat, Timetable, Rec } from '../models/growth.js';
import { auth, allow, can, hasPerm, w } from '../middleware/auth.js';
import { sendMail } from '../services/mail.js';
const r = Router();
r.use(auth);
const err = (res, s, m) => res.status(s).json({ error: m });
const str = (v, n) => String(v ?? '').trim().slice(0, n);
const day = (d = new Date()) => new Date(d.getTime() + 5.5 * 36e5).toISOString().slice(0, 10);
const weekKey = () => { const d = new Date(Date.now() + 5.5 * 36e5); const t = new Date(Date.UTC(d.getUTCFullYear(), 0, 1)); return `${d.getUTCFullYear()}-${Math.ceil(((d - t) / 864e5 + t.getUTCDay() + 1) / 7)}`; };
const BADGES = [['first', 'First test', (s) => s.tests >= 1], ['t10', '10 tests', (s) => s.tests >= 10], ['s3', '3-day streak', (s) => s.best >= 3], ['s7', '7-day streak', (s) => s.best >= 7], ['s30', '30-day streak', (s) => s.best >= 30], ['p500', '500 points', (s) => s.points >= 500], ['p2000', '2000 points', (s) => s.points >= 2000], ['ace', 'Scored 90%+', (s) => s.ace]];

// Called after every submitted test (see routes/tests.js) and after the daily question
export async function award(user, { right = 0, total = 0, score = 0, bonus = 0, tests = 1 } = {}) {
  try {
    let s = (await Stat.findOne({ user: user._id })) || new Stat({ user: user._id, institution: user.institutionId, name: user.name });
    const today = day(), y = day(new Date(Date.now() - 864e5));
    if (s.lastDay !== today) { s.streak = s.lastDay === y ? s.streak + 1 : 1; s.lastDay = today; s.best = Math.max(s.best, s.streak); }
    if (s.weekKey !== weekKey()) { s.weekKey = weekKey(); s.weekPoints = 0; }
    const pts = right * 10 + (score >= 90 ? 25 : score >= 70 ? 10 : 0) + bonus + (total ? 5 : 0);
    s.points += pts; s.weekPoints += pts; s.name = user.name; s.institution = user.institutionId;
    const done = await Attempt.countDocuments({ student: user._id, completed: true });
    const has = await Attempt.exists({ student: user._id, completed: true, score: { $gte: 90 } });
    s.badges = BADGES.filter(([, , f]) => f({ tests: done, best: s.best, points: s.points, ace: !!has })).map(([k]) => k);
    await s.save();
  } catch (e) { console.error('award', e.message); }
}

// ---------- my progress ----------
r.get('/me', w(async (req, res) => {
  const s = (await Stat.findOne({ user: req.user._id }).lean()) || { points: 0, streak: 0, best: 0, badges: [], weekPoints: 0 };
  const alive = s.lastDay === day() || s.lastDay === day(new Date(Date.now() - 864e5));
  const att = await Attempt.find({ student: req.user._id, completed: true }).sort('createdAt').limit(60).select('skill chapter score createdAt').lean();
  res.json({ ...s, streak: alive ? s.streak : 0, badges: BADGES.filter(([k]) => (s.badges || []).includes(k)).map(([k, l]) => ({ key: k, label: l })), allBadges: BADGES.map(([k, l]) => ({ key: k, label: l })), dailyDone: s.dailyDone === day(), progress: att.map((a) => ({ at: a.createdAt, score: a.score, subject: a.skill })) });
}));
// Daily question: same question for the student's class all day
r.get('/daily', w(async (req, res) => {
  const m = /class\s*(\d{1,2})/i.exec(req.user.programme || ''), level = m ? `Class ${m[1]}` : req.user.programme;
  const n = await Question.countDocuments({ level, status: 'approved' });
  if (!n) return res.json({ none: true });
  const seed = [...day() + level].reduce((a, c) => a + c.charCodeAt(0), 0) % n;
  const q = await Question.findOne({ level, status: 'approved' }).sort('_id').skip(seed).lean();
  res.json({ _id: q._id, text: q.text, options: q.options, skill: q.skill, done: (await Stat.findOne({ user: req.user._id }).select('dailyDone').lean())?.dailyDone === day() });
}));
r.post('/daily/answer', w(async (req, res) => {
  const q = await Question.findById(req.body.id).lean();
  if (!q) return err(res, 404, 'Question not found');
  const st = await Stat.findOne({ user: req.user._id });
  if (st?.dailyDone === day()) return err(res, 400, 'You already answered today. Come back tomorrow.');
  const ok = Number(req.body.chosen) === q.answerIndex;
  await award(req.user, { bonus: ok ? 15 : 3, tests: 0 });
  await Stat.updateOne({ user: req.user._id }, { dailyDone: day() });
  res.json({ correct: ok, answerIndex: q.answerIndex, explanation: q.explanation });
}));
// Leaderboard: school-wise, city-wise, state-wise, all India. period = week | all
r.get('/leaderboard', w(async (req, res) => {
  const scope = req.query.scope || 'school', field = req.query.period === 'all' ? 'points' : 'weekPoints';
  let f = { [field]: { $gt: 0 } };
  if (req.query.period !== 'all') f.weekKey = weekKey();
  if (scope !== 'all') {
    const me = await Institution.findById(req.user.institutionId).select('district state').lean();
    if (!me) return res.json([]);
    const ids = scope === 'school' ? [req.user.institutionId] : (await Institution.find(scope === 'city' ? { district: me.district } : { state: me.state }).select('_id').lean()).map((i) => i._id);
    f.institution = { $in: ids };
  }
  const rows = await Stat.find(f).sort(`-${field}`).limit(20).lean();
  const insts = await Institution.find({ _id: { $in: rows.map((x) => x.institution) } }).select('name').lean(), nm = Object.fromEntries(insts.map((i) => [String(i._id), i.name]));
  res.json(rows.map((x, i) => ({ rank: i + 1, name: x.name, school: nm[String(x.institution)] || 'Self learner', points: x[field], streak: x.streak, me: String(x.user) === String(req.user._id) })));
}));
// Weak areas: chapters where the student's accuracy is lowest
r.get('/weak', w(async (req, res) => {
  const at = await Attempt.find({ student: req.user._id, completed: true }).sort('-createdAt').limit(40).lean();
  const qs = await Question.find({ _id: { $in: at.flatMap((a) => a.questions.map((q) => q.question)) } }).select('chapter skill level').lean(), qm = Object.fromEntries(qs.map((q) => [String(q._id), q]));
  const agg = {};
  for (const a of at) for (const q of a.questions) { const m = qm[String(q.question)]; if (!m) continue; const k = `${m.level}|${m.skill}|${m.chapter || 'Full syllabus'}`; (agg[k] ||= { level: m.level, subject: m.skill, chapter: m.chapter || '', right: 0, total: 0 }); agg[k].total++; if (q.correct) agg[k].right++; }
  res.json(Object.values(agg).filter((x) => x.total >= 3).map((x) => ({ ...x, accuracy: Math.round((x.right / x.total) * 100) })).sort((a, b) => a.accuracy - b.accuracy).slice(0, 8));
}));
// Revision flashcards from the questions the student got wrong
r.get('/flashcards', w(async (req, res) => {
  const at = await Attempt.find({ student: req.user._id, completed: true }).sort('-createdAt').limit(10).lean();
  const wrong = at.flatMap((a) => a.questions.filter((q) => q.correct === false && Number.isInteger(q.chosen)).map((q) => q.question)).slice(0, 30);
  const qs = await Question.find({ _id: { $in: wrong } }).select('text options answerIndex explanation skill chapter').lean();
  res.json(qs.map((q) => ({ _id: q._id, subject: q.skill, chapter: q.chapter, front: q.text, answer: q.options[q.answerIndex], note: q.explanation })));
}));

// ---------- timetable ----------
r.get('/timetable', w(async (req, res) => {
  const classId = req.user.role === 'student' ? req.user.classId : req.query.classId;
  res.json(classId ? await Timetable.find({ institution: req.user.institutionId, classId }).sort('day period').lean() : []);
}));
r.post('/timetable', can('classes.manage'), w(async (req, res) => {
  const { classId, day: d, period, start, end, subject, teacher } = req.body;
  if (!(await ClassRoom.exists({ _id: classId, institution: req.user.institutionId })) || !(d >= 1 && d <= 7) || !subject) return err(res, 400, 'Choose class, day and subject');
  await Timetable.deleteOne({ classId, day: d, period });
  res.json(await Timetable.create({ institution: req.user.institutionId, classId, day: d, period: Number(period) || 1, start: str(start, 5), end: str(end, 5), subject: str(subject, 60), teacher: str(teacher, 60) }));
}));
r.delete('/timetable/:id', can('classes.manage'), w(async (req, res) => { await Timetable.deleteOne({ _id: req.params.id, institution: req.user.institutionId }); res.json({ ok: true }); }));

// ---------- reports ----------
r.get('/reports/class-subject', can('analytics.view'), w(async (req, res) => {
  const rs = await Result.aggregate([{ $match: { institution: req.user.institutionId } }, { $lookup: { from: 'users', localField: 'student', foreignField: '_id', as: 'u' } }, { $unwind: '$u' }, { $group: { _id: { c: '$u.programme', s: '$subject' }, avg: { $avg: { $multiply: [{ $divide: ['$marks', '$max'] }, 100] } }, n: { $sum: 1 } } }, { $sort: { '_id.c': 1, '_id.s': 1 } }]);
  res.json(rs.map((x) => ({ class: x._id.c, subject: x._id.s, average: Math.round(x.avg), entries: x.n })));
}));
r.get('/reports/defaulters', can('fees.view'), w(async (req, res) => {
  const rows = await Invoice.aggregate([{ $match: { institution: req.user.institutionId, status: { $ne: 'paid' }, dueDate: { $lt: new Date() } } }, { $group: { _id: '$student', due: { $sum: '$amount' }, items: { $sum: 1 } } }, { $sort: { due: -1 } }, { $limit: 200 }]);
  const us = await User.find({ _id: { $in: rows.map((x) => x._id) } }).select('name programme rollNo whatsapp').lean(), m = Object.fromEntries(us.map((u) => [String(u._id), u]));
  res.json(rows.map((x) => ({ name: m[String(x._id)]?.name, class: m[String(x._id)]?.programme, rollNo: m[String(x._id)]?.rollNo, phone: m[String(x._id)]?.whatsapp, due: x.due, items: x.items })));
}));
// Weekly summary to every parent (email to the student's and guardian's address). Also runs every Sunday evening.
export async function sendWeekly(institutionId) {
  const sts = await User.find({ institutionId, role: 'student' }).select('name email classId profile').lean(); let sent = 0;
  const since = new Date(Date.now() - 7 * 864e5);
  for (const s of sts) {
    const to = [s.email, s.profile?.fatherEmail, s.profile?.motherEmail, s.profile?.guardianEmail].filter((e) => /^\S+@\S+\.\S+$/.test(e || ''));
    if (!to.length) continue;
    const [att, tests, fees] = await Promise.all([Attendance.find({ classId: s.classId, createdAt: { $gt: since } }).lean(), Attempt.find({ student: s._id, completed: true, createdAt: { $gt: since } }).select('score').lean(), Invoice.find({ student: s._id, status: { $ne: 'paid' } }).select('amount').lean()]);
    const days = att.map((a) => a.records.find((x) => String(x.student) === String(s._id))?.present).filter((x) => x !== undefined), p = days.filter(Boolean).length;
    const text = `Weekly summary for ${s.name}\nAttendance this week: ${days.length ? `${p} of ${days.length} days` : 'not marked'}\nPractice tests: ${tests.length}${tests.length ? `, average ${Math.round(tests.reduce((t, a) => t + a.score, 0) / tests.length)}%` : ''}\nFees due: ₹${fees.reduce((t, i) => t + i.amount, 0)}\n\nLog in: ${process.env.SITE_URL || ''}`;
    await Promise.allSettled(to.map((e) => sendMail(e, `Weekly summary: ${s.name}`, text))); sent++;
  }
  return sent;
}
r.post('/reports/send-weekly', allow('institution'), w(async (req, res) => res.json({ students: await sendWeekly(req.user.institutionId) })));
let weeklyDone = '';
setInterval(async () => {
  try {
    const n = new Date(Date.now() + 5.5 * 36e5), day = n.toISOString().slice(0, 10);
    if (mongoose.connection.readyState !== 1 || weeklyDone === day || n.getUTCDay() !== 0 || n.getUTCHours() !== 13) return;
    weeklyDone = day;   // once per Sunday, in the 1 pm India time hour
    for (const i of await Institution.find({ claimedBy: { $ne: null } }).select('_id').lean()) await sendWeekly(i._id).catch(() => {});
  } catch (e) { console.error('Weekly summary failed:', e.message); }
}, 5 * 60000).unref();

// ---------- school modules: one list per kind ----------
// kind: who may read / who may write. Staff need the permission, the admin can always.
const KINDS = {
  library: { read: 'all', write: 'classes.manage' }, transport: { read: 'all', write: 'classes.manage' }, assets: { read: 'staff', write: 'classes.manage' },
  ptm: { read: 'all', write: 'notices.post' }, leave: { read: 'own', write: 'self' }, payslip: { read: 'own', write: 'admin' }, referral: { read: 'own', write: 'self' },
};
r.get('/rec/:kind', w(async (req, res) => {
  const k = KINDS[req.params.kind]; if (!k) return err(res, 404, 'Unknown list');
  const u = req.user, adminLike = u.role === 'institution' || u.role === 'superadmin', staffish = adminLike || u.role === 'staff';
  if (k.read === 'staff' && !staffish) return err(res, 403, 'Not allowed');
  const f = { kind: req.params.kind, institution: u.institutionId };
  if (k.read === 'own' && !adminLike) f.owner = u._id;
  res.json(await Rec.find(f).sort('-createdAt').limit(300).lean());
}));
r.post('/rec/:kind', w(async (req, res) => {
  const k = KINDS[req.params.kind]; if (!k) return err(res, 404, 'Unknown list');
  const u = req.user;
  if (k.write === 'admin' && u.role !== 'institution') return err(res, 403, 'Only the admin can do this');
  if (!['self', 'admin'].includes(k.write) && !hasPerm(u, k.write)) return err(res, 403, 'You do not have permission for this.');
  const data = Object.fromEntries(Object.entries(req.body.data || {}).slice(0, 20).map(([a, b]) => [str(a, 30), str(b, 300)]));
  if (!Object.values(data).some(Boolean)) return err(res, 400, 'Fill in the details');
  let owner = u._id, ownerName = u.name;
  if (req.params.kind === 'payslip') {
    const n = (v) => Math.max(0, Number(v) || 0), d = req.body.data || {};
    if (!/^\d{4}-\d{2}$/.test(d.month || '')) return err(res, 400, 'Choose the month');
    if (!(n(d.basic) > 0)) return err(res, 400, 'Enter the basic pay');
    data.basic = String(n(d.basic)); data.allowances = String(n(d.allowances)); data.deductions = String(n(d.deductions));
    data.net = String(d.net !== undefined && d.net !== '' ? n(d.net) : n(d.basic) + n(d.allowances) - n(d.deductions));   // net pay is worked out automatically
    if (await Rec.exists({ institution: u.institutionId, kind: 'payslip', owner: req.body.owner, 'data.month': d.month })) return err(res, 409, 'A payslip for this staff member and month already exists. Edit it instead.');
  }
  if (req.params.kind === 'payslip') { const t = await User.findOne({ _id: req.body.owner, institutionId: u.institutionId, role: 'staff' }).select('name'); if (!t) return err(res, 400, 'Choose a staff member'); owner = t._id; ownerName = t.name; }
  res.json(await Rec.create({ institution: u.institutionId, kind: req.params.kind, owner, ownerName, data, status: req.params.kind === 'leave' ? 'pending' : 'open' }));
}));
r.patch('/rec/:kind/:id', w(async (req, res) => {
  const k = KINDS[req.params.kind]; if (!k) return err(res, 404, 'Unknown list');
  const u = req.user, f = { _id: req.params.id, kind: req.params.kind, institution: u.institutionId }, rec = await Rec.findOne(f);
  if (!rec) return err(res, 404, 'Not found');
  if (req.params.kind === 'payslip') {   // ONLY the college admin can change a payslip, and always with a reason. Staff can only read.
    if (u.role !== 'institution') return err(res, 403, 'Only the college admin can edit payslips.');
    const reason = String(req.body.reason || '').trim().slice(0, 300); if (reason.length < 3) return err(res, 400, 'Please choose or write the reason (at least 3 letters).');
    const before = { ...rec.data, status: rec.status }, n = (v) => Math.max(0, Number(v) || 0), d = { ...rec.data, ...(req.body.data || {}) };
    if (req.body.data) { d.net = req.body.data.net !== undefined && req.body.data.net !== '' ? String(n(req.body.data.net)) : String(n(d.basic) + n(d.allowances) - n(d.deductions)); rec.data = Object.fromEntries(Object.entries(d).slice(0, 20).map(([a, b]) => [str(a, 30), str(b, 300)])); rec.markModified('data'); }
    if (['open', 'paid'].includes(req.body.status)) rec.status = req.body.status;
    await rec.save(); await Audit.create({ user: u._id, institution: u.institutionId, kind: 'payslip', action: 'edit', item: `${rec.ownerName} ${rec.data.month}`, byName: u.name, reason, before, after: { ...rec.data, status: rec.status } }).catch(() => {});
    return res.json(rec);
  }
  if (req.params.kind === 'leave') { if (u.role !== 'institution') return err(res, 403, 'Only the admin can approve leave'); rec.status = ['approved', 'rejected'].includes(req.body.status) ? req.body.status : rec.status; }
  else if (req.params.kind === 'ptm' && req.body.book) { if (u.role === 'staff' || u.role === 'institution') return err(res, 400, 'Parents and students book a slot'); const b = (rec.data.bookings || '').split('|').filter(Boolean); if (!b.includes(u.name)) b.push(u.name); if (b.length > Number(rec.data.slots || 99)) return err(res, 400, 'All slots are taken'); rec.data = { ...rec.data, bookings: b.join('|') }; rec.markModified('data'); }
  else if (['library', 'transport', 'assets'].includes(req.params.kind)) { if (!hasPerm(u, 'classes.manage')) return err(res, 403, 'No permission'); rec.status = str(req.body.status, 20) || rec.status; if (req.body.data) { rec.data = { ...rec.data, ...req.body.data }; rec.markModified('data'); } }
  else return err(res, 403, 'Not allowed');
  await rec.save(); res.json(rec);
}));
r.delete('/rec/:kind/:id', w(async (req, res) => {
  const k = KINDS[req.params.kind]; if (!k) return err(res, 404, 'Unknown list');
  const u = req.user, rec = await Rec.findOne({ _id: req.params.id, kind: req.params.kind, institution: u.institutionId });
  if (rec && req.params.kind === 'payslip') {   // payslips: only the college admin, with a reason
    if (u.role !== 'institution') return err(res, 403, 'Only the college admin can delete payslips.');
    const reason = String(req.body?.reason || '').trim().slice(0, 300); if (reason.length < 3) return err(res, 400, 'Please choose or write the reason (at least 3 letters).');
    await Audit.create({ user: u._id, institution: u.institutionId, kind: 'payslip', action: 'delete', item: `${rec.ownerName} ${rec.data.month}`, byName: u.name, reason, before: { ...rec.data, status: rec.status } }).catch(() => {});
  }
  if (!rec || !(u.role === 'institution' || String(rec.owner) === String(u._id) || (k.write.includes('.') && hasPerm(u, k.write)))) return err(res, 404, 'Not found');
  await rec.deleteOne(); res.json({ ok: true });
}));
export default r;
