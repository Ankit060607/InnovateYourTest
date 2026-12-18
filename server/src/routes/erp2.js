import { Router } from 'express';
import { User } from '../models/index.js';
import { ClassRoom, Invoice, Institution, Course, Grade } from '../models/erp.js';
import { auth, allow, can, w } from '../middleware/auth.js';
const r = Router();
r.use(auth);
const sa = allow('superadmin');
const iid = (req) => req.user.institutionId;
const err = (res, s, m) => res.status(s).json({ error: m });
// Default grade scale. Change these numbers to match your institution's grading policy.
export const POINTS = { O: 10, 'A+': 10, A: 9, 'B+': 8, B: 7, 'C+': 6, C: 5, D: 4, F: 0 };
const r2 = (n) => Math.round(n * 100) / 100;

r.patch('/classes/:id', can('classes.manage'), w(async (req, res) =>
  res.json(await ClassRoom.findOneAndUpdate({ _id: req.params.id, institution: iid(req) }, { totalCredits: Number(req.body.totalCredits) || 0 }, { new: true }))));
r.get('/courses', can('grades.manage'), w(async (req, res) => res.json(await Course.find({ institution: iid(req), classId: req.query.classId }).sort('semester code'))));
r.post('/courses', can('grades.manage'), w(async (req, res) => {
  const { classId, code, title, bucket, credits, semester, year, session } = req.body;
  if (!(await ClassRoom.exists({ _id: classId, institution: iid(req) })) || !code || !title || !(credits > 0)) return err(res, 400, 'Class, course code, title and credits are required');
  res.json(await Course.create({ institution: iid(req), classId, code: code.trim().toUpperCase(), title: title.trim(), bucket, credits: Number(credits), semester: Number(semester) || 1, year: Number(year) || new Date().getFullYear(), session: session || 'ODD' }));
}));
r.get('/courses/me', w(async (req, res) => {
  const [cs, gs] = await Promise.all([Course.find({ classId: req.user.classId }).sort('semester code'), Grade.find({ student: req.user._id })]);
  const g = Object.fromEntries(gs.map((x) => [String(x.course), x.grade]));
  res.json(cs.map((c) => ({ ...c.toObject(), grade: g[String(c._id)] || null })));
}));
r.get('/grades/:courseId', can('grades.manage'), w(async (req, res) => res.json(await Grade.find({ course: req.params.courseId, institution: iid(req) }).select('student grade'))));
r.post('/grades', can('grades.manage'), w(async (req, res) => {
  const c = await Course.findOne({ _id: req.body.courseId, institution: iid(req) });
  if (!c) return err(res, 404, 'Course not found');
  const own = new Set((await User.find({ institutionId: iid(req), role: 'student', classId: c.classId }).select('_id')).map((s) => String(s._id)));
  const ok = (req.body.rows || []).filter((x) => own.has(String(x.studentId)) && Object.hasOwn(POINTS, x.grade));
  await Promise.all(ok.map((x) => Grade.findOneAndUpdate({ student: x.studentId, course: c._id },
    { institution: iid(req), code: c.code, title: c.title, bucket: c.bucket, credits: c.credits, semester: c.semester, year: c.year, session: c.session, grade: x.grade }, { upsert: true })));
  res.json({ saved: ok.length });
}));

r.get('/performance/me', w(async (req, res) => {
  const gs = await Grade.find({ student: req.user._id }).sort('year semester code').lean();
  const cr = (a) => a.reduce((t, g) => t + g.credits, 0), wp = (a) => a.reduce((t, g) => t + g.credits * POINTS[g.grade], 0);
  const terms = {};
  gs.forEach((g) => (terms[`${g.year}|${g.session}|${g.semester}`] ||= []).push(g));
  const cls = req.user.classId ? await ClassRoom.findById(req.user.classId) : null;
  const earned = cr(gs.filter((g) => POINTS[g.grade] > 0)), u = req.user;
  res.json({
    profile: { name: u.name, email: u.email, whatsapp: u.whatsapp, programme: u.programme, erpId: u.erpId, rollNo: u.rollNo, status: u.status, institution: u.institution },
    cgpa: cr(gs) ? r2(wp(gs) / cr(gs)) : 0, earned, required: cls?.totalCredits || 0, pending: Math.max(0, (cls?.totalCredits || 0) - earned),
    terms: Object.entries(terms).map(([k, a]) => { const [year, session, semester] = k.split('|'); return { year, session, semester: Number(semester), credits: cr(a), sgpa: r2(wp(a) / cr(a)) }; }),
    courses: gs,
  });
}));

// ---- platform admin: sees every school and college ----
async function summaryFor(id) {
  const [classes, students, inv] = await Promise.all([ClassRoom.find({ institution: id }), User.find({ institutionId: id, role: 'student' }).select('classId'), Invoice.find({ institution: id })]);
  const now = new Date(), sum = (a) => a.reduce((t, i) => t + i.amount, 0);
  return classes.map((c) => {
    const ci = inv.filter((i) => String(i.classId) === String(c._id)), open = ci.filter((i) => i.status !== 'paid');
    return { _id: c._id, name: c.name, students: students.filter((s) => String(s.classId) === String(c._id)).length, total: sum(ci), collected: sum(ci.filter((i) => i.status === 'paid')), pending: sum(open), overdue: sum(open.filter((i) => i.dueDate < now)) };
  });
}
r.get('/admin/institutions/:id/summary', sa, w(async (req, res) => res.json(await summaryFor(req.params.id))));
r.get('/admin/stats', sa, w(async (req, res) => {
  const [institutions, students, learners, money, staff, pendingStaff] = await Promise.all([
    Institution.countDocuments({ claimedBy: { $ne: null } }), User.countDocuments({ role: 'student' }), User.countDocuments({ role: 'learner' }),
    Invoice.aggregate([{ $group: { _id: '$status', n: { $sum: '$amount' } } }]), User.countDocuments({ role: 'staff', approval: 'approved' }), User.countDocuments({ role: 'staff', approval: 'pending' })]);
  const m = Object.fromEntries(money.map((x) => [x._id, x.n]));
  res.json({ institutions, students, learners, staff, pendingStaff, collected: m.paid || 0, pending: m.pending || 0 });
}));
export default r;
