// Staff: approval, permissions, camera attendance reports and staff check-in.
// The school/college admin sees their own institution. The platform admin sees all, or one via ?institutionId=.
import { Router } from 'express';
import { User } from '../models/index.js';
import { Institution, ClassRoom, Attendance, Checkin } from '../models/erp.js';
import { auth, allow, canOrSuper, scopeInst, w } from '../middleware/auth.js';
import { PERMS, ALL_PERMS, STAFF_DEFAULT } from '../data/permissions.js';
const r = Router();
r.use(auth);
const err = (res, s, m) => res.status(s).json({ error: m });
const admin = allow('institution', 'superadmin');
const JPEG = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const today = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);   // India date
const iFilter = (req) => { const id = scopeInst(req); return id ? { institution: id } : {}; };

r.get('/permissions', (req, res) => res.json({ perms: PERMS, defaults: STAFF_DEFAULT }));

// ---------- approvals and permissions ----------
r.get('/', admin, w(async (req, res) => {
  const id = scopeInst(req), f = { role: 'staff', ...(id ? { institutionId: id } : {}), ...(req.query.approval ? { approval: req.query.approval } : {}) };
  res.json(await User.find(f).select('name email whatsapp designation approval permissions institution institutionId createdAt approvedAt lastActive').sort('approval -createdAt').limit(500));
}));
r.get('/summary', allow('institution', 'staff'), w(async (req, res) => {
  const id = req.user.institutionId, t = today();
  const [pending, active, submissions, checkins] = await Promise.all([
    User.countDocuments({ role: 'staff', institutionId: id, approval: 'pending' }), User.countDocuments({ role: 'staff', institutionId: id, approval: 'approved' }),
    Attendance.countDocuments({ institution: id, date: t, photo: { $exists: true } }), Checkin.countDocuments({ institution: id, date: t })]);
  res.json({ pending, active, submissions, checkins });
}));
// body: { approval: 'approved'|'rejected'|'pending', permissions: [...] }
r.patch('/:id', admin, w(async (req, res) => {
  const f = { _id: req.params.id, role: 'staff', ...(req.user.role === 'institution' ? { institutionId: req.user.institutionId } : {}) };
  const set = {};
  if (['approved', 'rejected', 'pending'].includes(req.body.approval)) { set.approval = req.body.approval; if (req.body.approval === 'approved') set.approvedAt = new Date(); }
  if (Array.isArray(req.body.permissions)) set.permissions = req.body.permissions.filter((p) => ALL_PERMS.includes(p));
  if (typeof req.body.designation === 'string') set.designation = req.body.designation.trim().slice(0, 60);
  const u = await User.findOneAndUpdate(f, set, { new: true });
  u ? res.json({ _id: u._id, name: u.name, approval: u.approval, permissions: u.permissions, designation: u.designation }) : err(res, 404, 'Staff member not found');
}));
r.delete('/:id', admin, w(async (req, res) => {
  const f = { _id: req.params.id, role: 'staff', ...(req.user.role === 'institution' ? { institutionId: req.user.institutionId } : {}) };
  (await User.findOneAndDelete(f)) ? res.json({ ok: true }) : err(res, 404, 'Staff member not found');
}));

// ---------- attendance reports (what staff submitted with the camera) ----------
r.get('/attendance-log', canOrSuper('attendance.view'), w(async (req, res) => {
  const f = { ...iFilter(req), photo: { $exists: true } };
  if (req.query.classId) f.classId = req.query.classId;
  if (req.query.date) f.date = req.query.date;
  const rows = await Attendance.find(f).select('-photo').sort('-submittedAt').limit(200).lean();
  const [cls, ins] = await Promise.all([ClassRoom.find({ _id: { $in: rows.map((x) => x.classId) } }).select('name').lean(), Institution.find({ _id: { $in: rows.map((x) => x.institution) } }).select('name').lean()]);
  const cn = Object.fromEntries(cls.map((c) => [String(c._id), c.name])), inn = Object.fromEntries(ins.map((i) => [String(i._id), i.name]));
  res.json(rows.map((x) => ({ _id: x._id, date: x.date, className: cn[String(x.classId)], classId: x.classId, institution: inn[String(x.institution)], submittedByName: x.submittedByName, submittedAt: x.submittedAt,
    present: x.records.filter((y) => y.present).length, absent: x.records.filter((y) => !y.present).length, photoSource: x.photoSource, revisions: x.revisions })));
}));
r.get('/attendance-log/:id', canOrSuper('attendance.view'), w(async (req, res) => {
  const a = await Attendance.findOne({ _id: req.params.id, ...iFilter(req) }).lean();
  if (!a) return err(res, 404, 'Not found');
  const sts = await User.find({ _id: { $in: a.records.map((x) => x.student) } }).select('name rollNo').lean();
  const m = Object.fromEntries(sts.map((s) => [String(s._id), s]));
  res.json({ ...a, className: (await ClassRoom.findById(a.classId).select('name'))?.name, rows: a.records.map((x) => ({ name: m[String(x.student)]?.name, rollNo: m[String(x.student)]?.rollNo, present: x.present })).sort((p, q) => String(p.rollNo || '').localeCompare(String(q.rollNo || ''), undefined, { numeric: true }) || String(p.name).localeCompare(q.name)) });
}));

// ---------- staff check-in (selfie), once per day ----------
r.get('/checkin/today', allow('staff'), w(async (req, res) => {
  const c = await Checkin.findOne({ staff: req.user._id, date: today() }).select('-photo');
  res.json({ date: today(), done: !!c, at: c?.at });
}));
r.post('/checkin', allow('staff'), w(async (req, res) => {
  const { photo, photoSource } = req.body;
  if (!photo || photo.length > 1.5e6 || !JPEG.test(photo)) return err(res, 400, 'Take your photo with the camera first.');
  try {
    await Checkin.create({ institution: req.user.institutionId, staff: req.user._id, staffName: req.user.name, date: today(), photo, photoSource: photoSource === 'upload' ? 'upload' : 'camera', at: new Date() });
  } catch (e) { if (e.code === 11000) return err(res, 409, 'You have already checked in today.'); throw e; }
  res.json({ ok: true });
}));
r.get('/checkins', canOrSuper('attendance.view'), w(async (req, res) => {
  const f = { ...iFilter(req), ...(req.query.date ? { date: req.query.date } : {}) };
  const rows = await Checkin.find(f).select('-photo').sort('-at').limit(200).lean();
  const ins = await Institution.find({ _id: { $in: rows.map((x) => x.institution) } }).select('name').lean(), inn = Object.fromEntries(ins.map((i) => [String(i._id), i.name]));
  res.json(rows.map((x) => ({ ...x, institution: inn[String(x.institution)] })));
}));
r.get('/checkins/:id/photo', canOrSuper('attendance.view'), w(async (req, res) => {
  const c = await Checkin.findOne({ _id: req.params.id, ...iFilter(req) }).select('photo');
  c ? res.json({ photo: c.photo }) : err(res, 404, 'Not found');
}));
export default r;
