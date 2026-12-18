import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { Institution } from '../models/erp.js';

export const sign = (u) => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

const pc = new Map();
export const bustPlan = (id) => pc.delete(String(id));
async function paidUntil(id) {
  const c = pc.get(String(id));
  if (c && Date.now() - c.t < 60000 && (!c.v || new Date(c.v) > new Date())) return c.v;
  const i = await Institution.findById(id).select('plan planExpiry').lean();
  const v = i?.plan === 'premium' && i.planExpiry && new Date(i.planExpiry) > new Date() ? i.planExpiry : null;
  pc.set(String(id), { t: Date.now(), v });
  return v;
}
export async function auth(req, res, next) {
  try {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(id);
    if (!req.user) throw new Error();
    if (req.user.role === 'staff' && req.user.approval !== 'approved') throw new Error();
    if (req.user.role === 'institution' && ['pending', 'rejected'].includes(req.user.approval)) throw new Error();
    if (req.user.plan === 'premium' && !(req.user.planExpiry && new Date(req.user.planExpiry) > new Date())) req.user.plan = 'free';
    if (req.user.institutionId) { const exp = await paidUntil(req.user.institutionId); if (exp) { req.user.plan = 'premium'; req.user.planExpiry = exp; } }
    User.updateOne({ _id: id }, { lastActive: new Date() }).exec().catch(() => {});
    next();
  } catch { res.status(401).json({ error: 'Please sign in again' }); }
}

export const allow = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Not allowed for your role' });
export const w = (f) => (req, res, next) => Promise.resolve(f(req, res, next)).catch(next);

export const hasPerm = (u, p) => u.role === 'institution' || (u.role === 'staff' && (u.permissions || []).includes(p));
export const can = (p) => (req, res, next) => (hasPerm(req.user, p) ? next() : res.status(403).json({ error: 'You do not have permission for this. Ask your school admin.' }));
export const canOrSuper = (p) => (req, res, next) => (req.user.role === 'superadmin' || hasPerm(req.user, p) ? next() : res.status(403).json({ error: 'You do not have permission for this. Ask your school admin.' }));
export const staffCan = (p) => (req, res, next) => (req.user.role !== 'staff' || hasPerm(req.user, p) ? next() : res.status(403).json({ error: 'You do not have permission for this. Ask your school admin.' }));
export const scopeInst = (req) => (req.user.role === 'superadmin' ? req.query.institutionId || req.body?.institutionId || null : req.user.institutionId);
