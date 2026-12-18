// Platform admin verifies every new school/college before it can log in
import { Router } from 'express';
import mongoose from 'mongoose';
import { User } from '../models/index.js';
import { Institution } from '../models/erp.js';
import { Notif } from '../models/extra.js';
import { auth, allow, w } from '../middleware/auth.js';
import { sendMail } from '../services/mail.js';
const r = Router();
r.use(auth, allow('superadmin'));

r.get('/', w(async (req, res) => {
  const status = ['pending', 'approved', 'rejected'].includes(req.query.status) ? req.query.status : 'pending';
  const f = { role: 'institution', approval: status === 'approved' ? { $nin: ['pending', 'rejected'] } : status };
  const us = await User.find(f).select('name email whatsapp institution institutionId institutionType approval createdAt').sort('-createdAt').limit(300).lean();
  const ins = Object.fromEntries((await Institution.find({ _id: { $in: us.map((u) => u.institutionId) } }).select('district state type').lean()).map((i) => [String(i._id), i]));
  res.json(us.map((u) => ({ ...u, district: ins[String(u.institutionId)]?.district, state: ins[String(u.institutionId)]?.state })));
}));

r.get('/count', w(async (req, res) => res.json({ pending: await User.countDocuments({ role: 'institution', approval: 'pending' }) })));

r.patch('/:id', w(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id) || !['approve', 'reject'].includes(req.body.action)) return res.status(400).json({ error: 'Invalid request' });
  const approval = req.body.action === 'approve' ? 'approved' : 'rejected';
  const u = await User.findOneAndUpdate({ _id: req.params.id, role: 'institution' }, { approval, approvedAt: new Date() }, { new: true });
  if (!u) return res.status(404).json({ error: 'Not found' });
  await Notif.create({ user: u._id, title: approval === 'approved' ? 'Your institution is approved' : 'Your registration was rejected', body: approval === 'approved' ? 'You can now log in and use all features.' : 'Please contact the platform administration.', kind: 'approval' });
  sendMail(u.email, approval === 'approved' ? 'Your institution is approved on InnovateYourTest' : 'Your InnovateYourTest registration was not approved',
    approval === 'approved' ? `Hello ${u.name},\n\n${u.institution} is verified. You can log in now: ${process.env.SITE_URL || ''}/login?as=institution` : `Hello ${u.name},\n\nWe could not approve the registration of ${u.institution}. Contact administration: ${process.env.ADMIN_EMAIL || ''} ${process.env.ADMIN_WHATSAPP ? '+' + process.env.ADMIN_WHATSAPP : ''}`).catch(() => {});
  if (approval === 'approved') Institution.updateOne({ _id: u.institutionId }, { verified: true }).exec();
  res.json({ ok: true, approval });
}));
export default r;
