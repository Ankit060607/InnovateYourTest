import { Router } from 'express';
import crypto from 'crypto';
import { User, Audit } from '../models/index.js';
import { Institution, ClassRoom, Invoice, Attendance, Result } from '../models/erp.js';
import { auth, allow, can, hasPerm, w } from '../middleware/auth.js';
import { enc, dec } from '../services/crypto.js';
const r = Router();
r.use(auth);
const inst = allow('institution');   // admin only: Razorpay keys
const iid = (req) => req.user.institutionId;
const err = (res, s, m) => res.status(s).json({ error: m });

// ---------- classes, settings, summary ----------
r.get('/classes', w(async (req, res) => res.json(await ClassRoom.find({ institution: iid(req) }))));
r.post('/classes', can('classes.manage'), w(async (req, res) => {
  if (!req.body.name?.trim()) return err(res, 400, 'Enter a class name');
  res.json(await ClassRoom.create({ institution: iid(req), name: req.body.name.trim() }));
}));
r.get('/settings', allow('institution', 'staff'), w(async (req, res) => {
  const i = await Institution.findById(iid(req)), admin = req.user.role === 'institution';
  res.json({ name: i.name, type: i.type, verified: i.verified, ...(admin ? { keyId: i.razorpay?.keyId, configured: !!i.razorpay?.secretEnc } : {}) });
}));
r.put('/settings/razorpay', inst, w(async (req, res) => {
  const { keyId, keySecret } = req.body;
  if (!/^rzp_(test|live)_/.test(keyId || '') || !keySecret) return err(res, 400, 'Enter a valid Razorpay Key ID (starts with rzp_) and Key Secret');
  await Institution.updateOne({ _id: iid(req) }, { razorpay: { keyId, secretEnc: enc(keySecret) } });
  res.json({ ok: true });
}));
r.get('/summary', can('students.view'), w(async (req, res) => {
  const [classes, students, inv] = await Promise.all([
    ClassRoom.find({ institution: iid(req) }),
    User.find({ institutionId: iid(req), role: 'student' }).select('classId'),
    Invoice.find({ institution: iid(req) }),
  ]);
  const now = new Date(), sum = (a) => a.reduce((t, i) => t + i.amount, 0);
  res.json(classes.map((c) => {
    const ci = inv.filter((i) => String(i.classId) === String(c._id)), open = ci.filter((i) => i.status !== 'paid');
    const row = { _id: c._id, name: c.name, students: students.filter((s) => String(s.classId) === String(c._id)).length };
    // money columns only for the admin or staff who may see fees
    return hasPerm(req.user, 'fees.view') ? { ...row, total: sum(ci), collected: sum(ci.filter((i) => i.status === 'paid')), pending: sum(open), overdue: sum(open.filter((i) => i.dueDate < now)) } : row;
  }));
}));
r.get('/students', can('students.view'), w(async (req, res) => res.json(await User.find({ institutionId: iid(req), role: 'student', ...(req.query.classId ? { classId: req.query.classId } : {}) }).select('name email whatsapp programme rollNo erpId'))));

// ---------- fees + Razorpay (each school uses its own Razorpay keys) ----------
// Who may do what with fees:
//   add (class-wise or student-wise)  -> admin, or staff with "fees.manage"
//   edit / delete / undo              -> ONLY the school/college admin, and a reason is always required (saved in the change log)
const DAY = 864e5;
export const lateOf = (inv, at = new Date()) => {   // late submission charge, worked out live
  if (inv.status === 'paid' || !inv.dueDate || new Date(inv.dueDate) >= at) return 0;
  const days = Math.max(1, Math.ceil((at - new Date(inv.dueDate)) / DAY));
  return Math.round((inv.lateFee || 0) + (inv.lateFeePerDay || 0) * Math.max(0, days - 1));
};
const withLate = (i) => { const o = i.toObject ? i.toObject() : i, late = lateOf(o); return { ...o, late, payable: o.status === 'paid' ? (o.paidAmount ?? o.amount) : o.amount + late }; };
const num = (v) => Math.max(0, Math.round(Number(v) || 0));
const logChange = (req, kind, action, item, reason, before, after) => Audit.create({ user: req.user._id, institution: iid(req), kind, action, item, byName: req.user.name, reason, before, after }).catch(() => {});
const needReason = (req, res) => { const t = String(req.body?.reason || req.query?.reason || '').trim(); if (t.length < 3) { err(res, 400, 'Please choose or write the reason (at least 3 letters).'); return null; } return t.slice(0, 300); };

r.post('/fees/assign', can('fees.manage'), w(async (req, res) => {
  const { classId, title, amount, dueDate, mode = 'class', studentIds = [] } = req.body, lateFee = num(req.body.lateFee), lateFeePerDay = num(req.body.lateFeePerDay);
  const c = await ClassRoom.findOne({ _id: classId, institution: iid(req) });
  if (!c || !String(title || '').trim() || !(Number(amount) > 0) || !dueDate) return err(res, 400, 'Class, fee name, amount and due date are required');
  const base = { institution: iid(req), classId, title: String(title).trim().slice(0, 80), amount: Math.round(Number(amount) * 100) / 100, dueDate, lateFee, lateFeePerDay, createdBy: req.user._id, createdByName: req.user.name };
  let sts;
  if (mode === 'students') {   // student-wise: only the chosen students of this class
    if (!Array.isArray(studentIds) || !studentIds.length) return err(res, 400, 'Choose at least one student');
    sts = await User.find({ _id: { $in: studentIds }, classId, institutionId: iid(req), role: 'student' }).select('_id');
    if (!sts.length) return err(res, 400, 'These students were not found in this class');
  } else {
    c.fees.push({ title: base.title, amount: base.amount, dueDate, lateFee, lateFeePerDay }); await c.save();   // new admissions into this class get it too
    sts = await User.find({ classId, institutionId: iid(req), role: 'student' }).select('_id');
  }
  await Invoice.insertMany(sts.map((s) => ({ ...base, student: s._id, scope: mode === 'students' ? 'student' : 'class' })));
  logChange(req, 'fee', 'add', `${base.title} Rs ${base.amount} (${mode === 'students' ? `${sts.length} students` : `whole class ${c.name}`})`, 'Fee added');
  res.json({ invoices: sts.length });
}));
// Students of a class, for the student-wise fee picker
r.get('/fees/pending', can('fees.view'), w(async (req, res) => {
  const [rows, classes] = await Promise.all([
    Invoice.find({ institution: iid(req), status: { $ne: 'paid' } }).populate({ path: 'student', model: 'User', select: 'name programme rollNo' }).sort('dueDate').limit(500),
    ClassRoom.find({ institution: iid(req) }).select('name').lean(),
  ]);
  const cn = Object.fromEntries(classes.map((c) => [String(c._id), c.name]));
  res.json(rows.filter((i) => i.student).map((i) => ({ ...withLate(i), student: { name: i.student.name, rollNo: i.student.rollNo, programme: cn[String(i.classId)] || i.student.programme || '' } })));
}));
// Admin: every fee entry with filters, so a wrong entry can be found and corrected
r.get('/fees/manage', inst, w(async (req, res) => {
  const f = { institution: iid(req) };
  if (req.query.classId) f.classId = req.query.classId;
  if (req.query.studentId) f.student = req.query.studentId;
  if (['paid', 'pending'].includes(req.query.status)) f.status = req.query.status === 'paid' ? 'paid' : { $ne: 'paid' };
  const [rows, classes] = await Promise.all([Invoice.find(f).populate({ path: 'student', model: 'User', select: 'name rollNo' }).sort('-createdAt').limit(400), ClassRoom.find({ institution: iid(req) }).select('name').lean()]);
  const cn = Object.fromEntries(classes.map((c) => [String(c._id), c.name]));
  res.json(rows.filter((i) => i.student).map((i) => ({ ...withLate(i), student: { _id: i.student._id, name: i.student.name, rollNo: i.student.rollNo }, className: cn[String(i.classId)] || '' })));
}));
r.get('/fees/log', inst, w(async (req, res) => res.json(await Audit.find({ institution: iid(req), kind: { $in: ['fee', 'payslip'] } }).sort('-createdAt').limit(200).lean())));
// Edit one fee entry (admin only, reason required, not after it is paid)
r.patch('/fees/:id', inst, w(async (req, res) => {
  const reason = needReason(req, res); if (!reason) return;
  const inv = await Invoice.findOne({ _id: req.params.id, institution: iid(req) });
  if (!inv) return err(res, 404, 'Fee not found');
  if (inv.status === 'paid') return err(res, 400, 'This fee is already paid, so it cannot be changed.');
  const before = { title: inv.title, amount: inv.amount, dueDate: inv.dueDate, lateFee: inv.lateFee, lateFeePerDay: inv.lateFeePerDay }, b = req.body;
  if ('title' in b) { if (!String(b.title).trim()) return err(res, 400, 'Fee name cannot be empty'); inv.title = String(b.title).trim().slice(0, 80); }
  if ('amount' in b) { if (!(Number(b.amount) > 0)) return err(res, 400, 'Enter a valid amount'); inv.amount = Number(b.amount); }
  if ('dueDate' in b && b.dueDate) inv.dueDate = b.dueDate;
  if ('lateFee' in b) inv.lateFee = num(b.lateFee);
  if ('lateFeePerDay' in b) inv.lateFeePerDay = num(b.lateFeePerDay);
  Object.assign(inv, { editedAt: new Date(), editedByName: req.user.name, orderId: undefined }); await inv.save();
  logChange(req, 'fee', 'edit', `${inv.title} (student ${inv.student})`, reason, before, { title: inv.title, amount: inv.amount, dueDate: inv.dueDate, lateFee: inv.lateFee, lateFeePerDay: inv.lateFeePerDay });
  res.json(withLate(inv));
}));
// Delete one unpaid fee entry (admin only, reason required)
r.delete('/fees/:id', inst, w(async (req, res) => {
  const reason = needReason(req, res); if (!reason) return;
  const inv = await Invoice.findOne({ _id: req.params.id, institution: iid(req) });
  if (!inv) return err(res, 404, 'Fee not found');
  if (inv.status === 'paid') return err(res, 400, 'This fee is already paid, so it cannot be deleted.');
  await inv.deleteOne();
  logChange(req, 'fee', 'delete', `${inv.title} Rs ${inv.amount} (student ${inv.student})`, reason, { title: inv.title, amount: inv.amount, dueDate: inv.dueDate });
  res.json({ ok: true });
}));
// Undo a whole class-wise fee added by mistake: removes every UNPAID entry of that fee and the fee from the class (admin only, reason required)
r.post('/fees/undo-class', inst, w(async (req, res) => {
  const reason = needReason(req, res); if (!reason) return;
  const { classId, title, amount, dueDate } = req.body;
  const c = await ClassRoom.findOne({ _id: classId, institution: iid(req) });
  if (!c) return err(res, 404, 'Class not found');
  const day = new Date(dueDate), q = { institution: iid(req), classId, title, amount: Number(amount), status: { $ne: 'paid' }, dueDate: { $gte: new Date(+day - DAY / 2), $lte: new Date(+day + DAY / 2) } };
  const del = await Invoice.deleteMany(q);
  c.fees = c.fees.filter((f) => !(f.title === title && f.amount === Number(amount) && Math.abs(new Date(f.dueDate) - day) < DAY / 2)); await c.save();
  logChange(req, 'fee', 'undo-class', `${title} Rs ${amount} removed from ${c.name} (${del.deletedCount} entries)`, reason);
  res.json({ removed: del.deletedCount });
}));
r.get('/fees/ledger', w(async (req, res) => {
  if (req.user.role !== 'student' && !hasPerm(req.user, 'fees.view')) return err(res, 403, 'You do not have permission for this. Ask your school admin.');
  const f = req.user.role === 'student' ? { student: req.user._id } : { student: req.query.studentId, institution: iid(req) };
  res.json((await Invoice.find(f).sort('dueDate')).map(withLate));
}));
r.post('/fees/:id/order', w(async (req, res) => {
  const inv = await Invoice.findOne({ _id: req.params.id, student: req.user._id, status: { $ne: 'paid' } });
  if (!inv) return err(res, 404, 'Fee not found or already paid');
  const i = await Institution.findById(inv.institution);
  if (!i.razorpay?.secretEnc) return err(res, 400, 'Your school has not set up online payments yet');
  const late = lateOf(inv);
  const rz = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + Buffer.from(`${i.razorpay.keyId}:${dec(i.razorpay.secretEnc)}`).toString('base64') },
    body: JSON.stringify({ amount: Math.round((inv.amount + late) * 100), currency: 'INR', receipt: String(inv._id) }),
  });
  const o = await rz.json();
  if (!rz.ok) return err(res, 502, o.error?.description || 'Razorpay could not create the order');
  inv.orderId = o.id; inv.lateCharged = late; await inv.save();
  res.json({ orderId: o.id, keyId: i.razorpay.keyId, amount: o.amount, name: i.name });
}));
r.post('/fees/verify', w(async (req, res) => {
  const { orderId, paymentId, signature = '' } = req.body;
  const inv = await Invoice.findOne({ orderId, student: req.user._id });
  if (!inv) return err(res, 404, 'Order not found');
  const i = await Institution.findById(inv.institution);
  const exp = crypto.createHmac('sha256', dec(i.razorpay.secretEnc)).update(`${orderId}|${paymentId}`).digest('hex');
  if (exp.length !== signature.length || !crypto.timingSafeEqual(Buffer.from(exp), Buffer.from(signature))) return err(res, 400, 'Payment could not be verified');
  Object.assign(inv, { status: 'paid', paidAt: new Date(), paymentId, paidAmount: inv.amount + (inv.lateCharged || 0) }); await inv.save();
  res.json({ ok: true });
}));

// ---------- attendance + results ----------
const JPEG = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
r.post('/attendance', can('attendance.mark'), w(async (req, res) => {
  const { classId, date, absent = [], photo, photoSource } = req.body, staff = req.user.role === 'staff';
  if (!(await ClassRoom.exists({ _id: classId, institution: iid(req) })) || !/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return err(res, 400, 'Choose a class and date');
  if (photo && (photo.length > 1.5e6 || !JPEG.test(photo))) return err(res, 400, 'The photo could not be read. Please take it again.');
  if (staff && !photo) return err(res, 400, 'Take the attendance photo with the camera before you submit.');
  const sts = await User.find({ classId, institutionId: iid(req), role: 'student' }).select('_id');
  const records = sts.map((s) => ({ student: s._id, present: !absent.includes(String(s._id)) }));
  const set = { institution: iid(req), records, submittedBy: req.user._id, submittedByName: req.user.name, submittedAt: new Date(), ...(photo ? { photo, photoSource: photoSource === 'upload' ? 'upload' : 'camera' } : {}) };
  await Attendance.findOneAndUpdate({ classId, date }, { $set: set, $inc: { revisions: 1 } }, { upsert: true });
  res.json({ marked: records.length });
}));
r.get('/attendance/me', w(async (req, res) => {
  const days = await Attendance.find({ classId: req.user.classId });
  const mine = days.map((d) => ({ date: d.date, present: d.records.find((x) => String(x.student) === String(req.user._id))?.present })).filter((d) => d.present !== undefined);
  const p = mine.filter((d) => d.present).length;
  res.json({ percent: mine.length ? Math.round((p / mine.length) * 100) : 0, total: mine.length, present: p, days: mine.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 60) });
}));
r.post('/results', can('marks.enter'), w(async (req, res) => {
  const { exam, subject, max, rows = [] } = req.body;
  if (!exam || !subject || !(max > 0)) return err(res, 400, 'Exam, subject and maximum marks are required');
  const own = new Set((await User.find({ institutionId: iid(req), role: 'student' }).select('_id')).map((s) => String(s._id)));
  const ok = rows.filter((x) => own.has(String(x.studentId)) && x.marks !== '' && x.marks != null && Number(x.marks) >= 0 && Number(x.marks) <= Number(max));
  await Result.deleteMany({ institution: iid(req), exam, subject, student: { $in: ok.map((x) => x.studentId) } });
  await Result.insertMany(ok.map((x) => ({ institution: iid(req), student: x.studentId, exam, subject, marks: Number(x.marks), max: Number(max) })));
  res.json({ saved: ok.length });
}));
r.get('/results/me', w(async (req, res) => res.json(await Result.find({ student: req.user._id }).sort('-createdAt'))));

// ---------- platform admin ----------
r.get('/admin/institutions', allow('superadmin'), w(async (req, res) => {
  const list = await Institution.find({ claimedBy: { $ne: null } }).sort('-createdAt').lean();
  const counts = await User.aggregate([{ $match: { role: 'student' } }, { $group: { _id: '$institutionId', n: { $sum: 1 } } }]);
  const m = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  res.json(list.map((i) => ({ _id: i._id, name: i.name, type: i.type, district: i.district, verified: i.verified, students: m[String(i._id)] || 0, razorpay: !!i.razorpay?.secretEnc })));
}));
r.patch('/admin/institutions/:id', allow('superadmin'), w(async (req, res) => res.json(await Institution.findByIdAndUpdate(req.params.id, { verified: !!req.body.verified }, { new: true }).select('name verified'))));
export default r;
