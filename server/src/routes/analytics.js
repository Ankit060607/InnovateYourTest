import { Router } from 'express';
import { User, Attempt } from '../models/index.js';
import { auth, allow, staffCan } from '../middleware/auth.js';
const r = Router();
r.use(auth, allow('superadmin', 'faculty', 'hod', 'placement', 'iqac', 'admin', 'institution', 'staff'), staffCan('analytics.view'));

const DAY = 864e5;
const scope = (u) => ({ role: { $in: ['student', 'learner'] }, ...(u.role === 'superadmin' ? {} : { institutionId: u.institutionId }), ...(u.role === 'hod' ? { department: u.department } : {}) });

async function supportFlags(students) {
  const attempts = await Attempt.find({ student: { $in: students.map((s) => s._id) }, completed: true }).sort('-createdAt');
  const by = {};
  attempts.forEach((a) => (by[a.student] ||= []).push(a));
  const flags = [];
  for (const s of students) {
    const reasons = [];
    if (!s.lastActive || Date.now() - s.lastActive > 10 * DAY) reasons.push('Inactive for 10 days or more');
    const bySkill = {};
    (by[s._id] || []).forEach((a) => (bySkill[a.skill] ||= []).push(a.score));
    for (const [skill, sc] of Object.entries(bySkill))
      if (sc.length >= 2 && sc[0] < 40 && sc[1] < 40) reasons.push(`Below 40% in ${skill} for two tests in a row`);
    if (reasons.length) flags.push({ _id: s._id, name: s.name, programme: s.programme, reasons });
  }
  return flags;
}

r.get('/overview', async (req, res) => {
  const students = await User.find(scope(req.user));
  const ids = students.map((s) => s._id);
  const weekAgo = new Date(Date.now() - 7 * DAY);
  const attempts = await Attempt.find({ student: { $in: ids }, completed: true });
  const active = new Set((await Attempt.find({ student: { $in: ids }, createdAt: { $gte: weekAgo } })).map((a) => String(a.student)));
  const avg = attempts.length ? Math.round(attempts.reduce((t, a) => t + a.score, 0) / attempts.length) : 0;
  const perStudent = {};
  attempts.forEach((a) => (perStudent[a.student] ||= []).push(a.score));
  const ready = Object.values(perStudent).filter((s) => s.reduce((t, x) => t + x, 0) / s.length >= 60).length;
  const flags = await supportFlags(students);
  const pct = (n) => (students.length ? Math.round((n / students.length) * 100) : 0);
  res.json({ enrolled: students.length, activeThisWeek: active.size, testsTaken: attempts.length, avgScore: avg,
    placementReadyPct: pct(ready), participationPct: pct(active.size), needsSupport: flags.length, flags });
});

// Skill x programme heatmap: average % correct
r.get('/heatmap', async (req, res) => {
  const students = await User.find(scope(req.user));
  const prog = Object.fromEntries(students.map((s) => [String(s._id), s.programme]));
  const attempts = await Attempt.find({ student: { $in: students.map((s) => s._id) }, completed: true });
  const cells = {};
  attempts.forEach((a) => {
    const k = `${a.skill}|${prog[a.student]}`;
    cells[k] ||= { t: 0, n: 0 };
    cells[k].t += a.score; cells[k].n++;
  });
  res.json(Object.entries(cells).map(([k, v]) => {
    const [skill, programme] = k.split('|');
    return { skill, programme, pct: Math.round(v.t / v.n) };
  }));
});

r.get('/students', async (req, res) => res.json(await User.find(scope(req.user)).select('-passwordHash').limit(500)));
export default r;
