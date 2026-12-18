import { Router } from 'express';
import { Question, Attempt } from '../models/index.js';
import { auth, w } from '../middleware/auth.js';
import { buildQuestions } from '../services/questions.js';
import { award } from './growth.js';
import { getPlans } from './billing.js';
import { LEVELS, SCHOOL, COLLEGE, EXAMS, parseRequest } from '../data/curriculum.js';
const r = Router();

// Public: the whole curriculum for dropdowns (class -> subject -> chapters)
r.get('/curriculum', (req, res) => res.json({ levels: LEVELS, school: Object.keys(SCHOOL), college: Object.keys(COLLEGE), exams: EXAMS }));

r.use(auth);
// "class 10 maths 50 questions" -> filled-in selections
r.post('/parse', (req, res) => res.json(parseRequest(String(req.body.text || '').slice(0, 200))));

// A student's own level, e.g. "Class 8-A" -> "Class 8"
export const levelOf = (u) => { const m = /class\s*(\d{1,2})/i.exec(u.programme || ''); return m ? `Class ${m[1]}` : (LEVELS[u.programme] ? u.programme : null); };

r.post('/start', w(async (req, res) => {
  const level = req.body.level || levelOf(req.user);
  const subject = req.body.subject, chapter = req.body.chapter || '';
  const count = Math.max(5, Math.min(Number(req.body.count) || 10, 50));
  if (!LEVELS[level] || !(subject in LEVELS[level])) return res.status(400).json({ error: 'Choose a class and subject from the list' });
  if (chapter && !LEVELS[level][subject].includes(chapter)) return res.status(400).json({ error: 'Choose a chapter from the list' });

  // Questions written by the Premium AI are a Paid feature. We ask for payment BEFORE anything is generated (HTTP 402, the app opens the payment window).
  const premium = req.user.plan === 'premium', engine = ['premium', 'claude'].includes(req.body.engine) ? 'premium' : 'standard';
  // Paid is checked live on every request (middleware/auth.js): a plan that ended a second ago is already Free here, so Start asks for payment again.
  const needPay = async (why) => res.status(402).json({ error: why, needPlan: true, plans: (await getPlans(req.user.role === 'institution' ? req.user.institutionId : null)).filter((p) => p.enabled && p.price > 0) });
  if (engine !== 'standard' && !premium) return needPay(req.user.planExpiry ? 'Your Paid plan has ended. Renew to use the Premium AI.' : 'Premium AI questions are part of the Paid plan. Choose a plan to continue.');
  // Every test is written by AI in real time, fresh for this student. If the AI is busy the saved bank and the built-in set fill in, so a test is always made.
  const difficulty = ['easy', 'medium', 'hard'].includes(req.body.difficulty) ? req.body.difficulty : 'medium';
  if (!premium && process.env.FREE_AI_GENERATION === '0') return needPay('AI questions are part of the Paid plan. Choose a plan to continue.');
  // so the same student does not get the same questions again, tell the AI what this student already had
  const prev = await Attempt.find({ student: req.user._id, skill: subject, level, ...(chapter ? { chapter } : {}) }).sort('-createdAt').limit(5).select('questions.question').lean();
  const prevIds = prev.flatMap((a) => a.questions.map((q) => q.question));
  const avoid = (await Question.find({ _id: { $in: prevIds } }).limit(12).select('text').lean()).map((q) => q.text);
  let qs = [], notice = '';
  try {
    const built = await buildQuestions({ skill: subject, level, chapter, difficulty, count, avoid }, engine === 'premium' && premium ? 'premium' : 'free', engine, { excludeIds: prevIds });
    const saved = built.fresh.length ? await Question.insertMany(built.fresh) : [];
    qs = [...saved.map((d) => d.toObject()), ...built.reuse];
    notice = built.notice;
  } catch (e) { return res.status(503).json({ error: 'Could not prepare the test right now. Please press Start test again.' }); }
  for (let i = qs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [qs[i], qs[j]] = [qs[j], qs[i]]; }
  qs = qs.slice(0, count);   // exactly what was asked for
  const attempt = await Attempt.create({ student: req.user._id, skill: subject, level, chapter, questions: qs.map((q) => ({ question: q._id })) });
  // never send answers to the client
  res.json({ attemptId: attempt._id, level, subject, chapter, notice, short: qs.length < count, questions: qs.map(({ _id, text, options }) => ({ _id, text, options })) });
}));

r.post('/submit', w(async (req, res) => {
  const { attemptId, answers } = req.body; // answers: { questionId: chosenIndex }
  const a = await Attempt.findOne({ _id: attemptId, student: req.user._id });
  if (!a || a.completed) return res.status(400).json({ error: 'Attempt not found or already submitted' });
  const bank = await Question.find({ _id: { $in: a.questions.map((q) => q.question) } });
  const map = Object.fromEntries(bank.map((q) => [String(q._id), q]));
  let right = 0, wrong = 0, skipped = 0;
  a.questions = a.questions.map((q) => {
    const chosen = answers?.[String(q.question)];
    const has = Number.isInteger(chosen);
    const correct = has && chosen === map[String(q.question)].answerIndex;
    if (correct) right++; else if (has) wrong++; else skipped++;
    return { question: q.question, chosen: has ? chosen : undefined, correct };
  });
  a.score = Math.round((right / a.questions.length) * 100);
  a.completed = true;
  await a.save();
  await award(req.user, { right, total: a.questions.length, score: a.score });
  const review = a.questions.map((q) => ({ ...q.toObject(), text: map[String(q.question)].text, options: map[String(q.question)].options,
    answerIndex: map[String(q.question)].answerIndex, explanation: map[String(q.question)].explanation }));   // solutions for everyone
  res.json({ score: a.score, right, wrong, skipped, total: a.questions.length, level: a.level, subject: a.skill, chapter: a.chapter, review });
}));

r.get('/mine', w(async (req, res) => res.json(await Attempt.find({ student: req.user._id, completed: true }).select('skill level chapter score questions createdAt').sort('-createdAt').limit(100))));
export default r;
