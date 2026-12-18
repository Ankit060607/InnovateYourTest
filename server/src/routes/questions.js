import { Router } from 'express';
import { Question, Audit } from '../models/index.js';
import { auth, allow, staffCan, w } from '../middleware/auth.js';
import { generateQuestions } from '../services/ai.js';
import { LEVELS } from '../data/curriculum.js';
const r = Router();
r.use(auth, allow('superadmin', 'faculty', 'hod', 'admin', 'institution', 'staff'), staffCan('questions.manage'));

// Questions go live immediately. No approval step.
r.post('/generate', w(async (req, res) => {
  const { skill, level, chapter = '', difficulty = 'medium', plan = 'free' } = req.body;
  const count = Math.max(1, Math.min(Number(req.body.count) || 10, 50));
  if (!LEVELS[level] || !(skill in LEVELS[level])) return res.status(400).json({ error: 'Choose a class and subject from the list' });
  const saved = await Question.insertMany(await generateQuestions({ skill, level, chapter, difficulty, count }, plan));
  await Audit.create({ user: req.user._id, action: 'generate', item: `${saved.length} ${level} ${skill}` });
  res.json(saved);
}));

r.get('/', w(async (req, res) => {
  const f = {};
  for (const k of ['level', 'skill', 'chapter']) if (req.query[k]) f[k] = req.query[k];
  res.json(await Question.find(f).sort('-createdAt').limit(200));
}));
r.get('/stats', w(async (req, res) => res.json(await Question.aggregate([{ $group: { _id: { level: '$level', skill: '$skill' }, n: { $sum: 1 } } }, { $sort: { '_id.level': 1 } }]))));
r.delete('/:id', w(async (req, res) => { await Question.findByIdAndDelete(req.params.id); res.json({ ok: true }); }));
export default r;
