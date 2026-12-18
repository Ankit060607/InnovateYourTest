// Student accounts. Only the school or college (admin, or staff with permission) can create a student.
// A student can fill and change their own details after login, except name, roll no, mobile and email.
import { Router } from 'express';
import crypto from 'crypto';
import { User } from '../models/index.js';
import { Institution, ClassRoom, Invoice } from '../models/erp.js';
import { auth, allow, can, canOrSuper, w } from '../middleware/auth.js';
import { phone } from './auth.js';
import { sendMail } from '../services/mail.js';
import { SECTIONS, KEYS, STUDENT_KEYS, LOCKED, cleanProfile, completeness } from '../data/studentFields.js';
const r = Router();
r.use(auth);
const iid = (req) => req.user.institutionId;
const err = (res, s, m) => res.status(s).json({ error: m });
const JPEG = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const goodPhoto = (p) => typeof p === 'string' && p.length < 2.5e5 && JPEG.test(p);
const own = (req) => (req.user.role === 'superadmin' ? {} : { institutionId: iid(req) });
const view = (u) => ({ _id: u._id, name: u.name, email: u.email, whatsapp: u.whatsapp, rollNo: u.rollNo, studentId: u.erpId, enrolmentNo: u.enrolmentNo, section: u.section, classId: u.classId,
  className: u.programme, institution: u.institution, profile: u.profile || {}, photo: u.photo, completeness: completeness(u.profile, u.photo) });

async function newStudentId() {
  for (let i = 0; i < 10; i++) {
    const id = 'IYT' + String(new Date().getFullYear()).slice(-2) + String(crypto.randomInt(0, 1e6)).padStart(6, '0');
    if (!(await User.exists({ erpId: id }))) return id;
  }
  throw new Error('Could not make a Student ID. Please try again.');
}

r.get('/fields', (req, res) => res.json({ sections: SECTIONS, locked: LOCKED }));

// ---------- the student's own profile ----------
r.get('/me', allow('student'), w(async (req, res) => res.json(view(await User.findById(req.user._id).select('+photo')))));
r.patch('/me', allow('student'), w(async (req, res) => {
  if (LOCKED.some((k) => k in req.body)) return err(res, 403, 'Name, roll number, mobile number and email can be changed only by your school office.');
  const { clean, error } = cleanProfile(req.body.profile, STUDENT_KEYS);
  if (error) return err(res, 400, error);
  const set = Object.fromEntries(Object.entries(clean).map(([k, v]) => [`profile.${k}`, v]));
  if ('photo' in req.body) { if (req.body.photo && !goodPhoto(req.body.photo)) return err(res, 400, 'Use a smaller JPEG photo'); set.photo = req.body.photo || ''; }
  const u = await User.findByIdAndUpdate(req.user._id, { $set: set }, { new: true }).select('+photo');
  res.json(view(u));
}));

// ---------- school side ----------
r.get('/', can('students.view'), w(async (req, res) => {
  const f = { institutionId: iid(req), role: 'student', ...(req.query.classId ? { classId: req.query.classId } : {}) };
  if (req.query.q) { const q = String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); f.$or = ['name', 'rollNo', 'erpId', 'whatsapp', 'email'].map((k) => ({ [k]: { $regex: q, $options: 'i' } })); }
  const rows = await User.find(f).select('name email whatsapp rollNo erpId programme profile createdAt').sort('programme rollNo name').limit(300).lean();
  res.json(rows.map((u) => ({ _id: u._id, name: u.name, rollNo: u.rollNo, studentId: u.erpId, className: u.programme, whatsapp: u.whatsapp, email: u.email, completeness: completeness(u.profile), createdAt: u.createdAt })));
}));

r.post('/', can('students.create'), w(async (req, res) => {
  const { name, email, whatsapp, rollNo, classId, section, enrolmentNo, profile, photo } = req.body;
  const mail = String(email || '').toLowerCase().trim(), mob = phone(whatsapp);
  if (!String(name || '').trim() || !/^\S+@\S+\.\S+$/.test(mail) || mob.length < 12 || mob.length > 13) return err(res, 400, 'Student name, a valid email (used to log in) and a 10 digit mobile number are required');
  if (!String(rollNo || '').trim()) return err(res, 400, 'Enter the roll number');
  const cls = await ClassRoom.findOne({ _id: classId, institution: iid(req) });
  if (!cls) return err(res, 400, 'Choose the class');
  if (await User.exists({ institutionId: iid(req), role: 'student', classId: cls._id, rollNo: String(rollNo).trim() })) return err(res, 409, `Roll number ${String(rollNo).trim()} is already used in ${cls.name}.`);
  if (await User.exists({ email: mail })) return err(res, 409, 'This email is already used by another account.');
  const { clean, error } = cleanProfile(profile);
  if (error) return err(res, 400, error);
  if (photo && !goodPhoto(photo)) return err(res, 400, 'Use a smaller JPEG photo');
  const inst = await Institution.findById(iid(req));
  const u = await User.create({ name: String(name).trim().slice(0, 80), email: mail, whatsapp: mob, role: 'student', rollNo: String(rollNo).trim().slice(0, 20), erpId: await newStudentId(),
    enrolmentNo: String(enrolmentNo || '').trim().slice(0, 30) || undefined, section: String(section || '').trim().slice(0, 10) || undefined, institution: inst.name, institutionId: inst._id,
    institutionType: inst.type === 'school' ? 'school' : 'college', classId: cls._id, programme: cls.name, profile: clean, photo: photo || undefined, createdBy: req.user._id });
  if (cls.fees.length) await Invoice.insertMany(cls.fees.map((f) => ({ institution: inst._id, student: u._id, classId: cls._id, title: f.title, amount: f.amount, dueDate: f.dueDate, lateFee: f.lateFee || 0, lateFeePerDay: f.lateFeePerDay || 0, createdBy: req.user._id, createdByName: req.user.name })));
  sendMail(mail, `Your login for ${inst.name}`, `Hello ${u.name},\n\n${inst.name} has created your InnovateYourTest account.\n\nLogin email: ${mail}\nStudent ID (for school records): ${u.erpId}\n\nSign in at ${process.env.SITE_URL || 'https://innovateyourtest.com'}/login with this email. We will send a 6-digit OTP to this email. No password is needed.`).catch(() => {});
  res.json({ ...view(u), photo: undefined });
}));

r.get('/:id', canOrSuper('students.view'), w(async (req, res) => {
  const u = await User.findOne({ _id: req.params.id, role: 'student', ...own(req) }).select('+photo');
  u ? res.json(view(u)) : err(res, 404, 'Student not found');
}));

// Staff with "students.edit" (or the admin) can change anything, including the locked fields
r.patch('/:id', can('students.edit'), w(async (req, res) => {
  const set = {}, b = req.body;
  if ('name' in b) { if (!String(b.name).trim()) return err(res, 400, 'Name cannot be empty'); set.name = String(b.name).trim().slice(0, 80); }
  if ('rollNo' in b) set.rollNo = String(b.rollNo || '').trim().slice(0, 20);
  if ('whatsapp' in b) { const m = phone(b.whatsapp); if (m.length < 12 || m.length > 13) return err(res, 400, 'Enter a 10 digit mobile number'); set.whatsapp = m; }
  if ('email' in b) {
    const m = String(b.email).toLowerCase().trim();
    if (!/^\S+@\S+\.\S+$/.test(m)) return err(res, 400, 'Enter a valid email');
    if (await User.exists({ email: m, _id: { $ne: req.params.id } })) return err(res, 409, 'This email is already used by another account.');
    set.email = m;
  }
  if ('enrolmentNo' in b) set.enrolmentNo = String(b.enrolmentNo || '').trim().slice(0, 30);
  if ('section' in b) set.section = String(b.section || '').trim().slice(0, 10);
  if (b.classId) { const c = await ClassRoom.findOne({ _id: b.classId, institution: iid(req) }); if (!c) return err(res, 400, 'Choose a class from your school'); set.classId = c._id; set.programme = c.name; }
  const { clean, error } = cleanProfile(b.profile, KEYS);
  if (error) return err(res, 400, error);
  Object.entries(clean).forEach(([k, v]) => { set[`profile.${k}`] = v; });
  if ('photo' in b) { if (b.photo && !goodPhoto(b.photo)) return err(res, 400, 'Use a smaller JPEG photo'); set.photo = b.photo || ''; }
  const cur = await User.findOne({ _id: req.params.id, role: 'student', institutionId: iid(req) });
  if (!cur) return err(res, 404, 'Student not found');
  const rc = set.classId || cur.classId, rn = 'rollNo' in set ? set.rollNo : cur.rollNo;
  if (rn && (await User.exists({ _id: { $ne: cur._id }, institutionId: iid(req), role: 'student', classId: rc, rollNo: rn }))) return err(res, 409, `Roll number ${rn} is already used in that class.`);
  const u = await User.findByIdAndUpdate(cur._id, { $set: set }, { new: true }).select('+photo');
  res.json(view(u));
}));
export default r;
