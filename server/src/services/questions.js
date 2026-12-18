// One place that ALWAYS returns the number of questions asked for:
//   1. fresh questions written by AI
//   2. if the AI is down or short: unseen questions saved earlier in the bank (same class, subject, chapter)
//   3. if still short: the built-in generator (services/offline.js), which needs no AI at all
// So "Start test" never ends in an error screen. `notice` tells the student when the built-in set was used.
import { Question } from '../models/index.js';
import { generateQuestions } from './ai.js';
import { offlineQuestions } from './offline.js';

const key = (t) => String(t).toLowerCase().replace(/\W+/g, ' ').trim();

export async function buildQuestions(p, plan, engine, { excludeIds = [] } = {}) {
  const want = p.count, avoid = p.avoid || [];
  let fresh = [], aiDown = false;
  const limit = Number(process.env.QUESTION_AI_TIMEOUT_MS) || 60000;   // never keep the student waiting more than this for the AI
  try { fresh = await Promise.race([generateQuestions(p, plan, engine), new Promise((_, no) => setTimeout(() => no(new Error('AI took too long')), limit))]); }
  catch (e) { aiDown = true; console.error('AI could not write questions, using the bank / built-in set.', e.detail || e.message); }
  const seen = new Set([...avoid.map(key), ...fresh.map((q) => key(q.text))]);
  fresh = fresh.slice(0, want);

  let reuse = [];
  if (fresh.length < want) {
    try {
      const match = { status: 'approved', skill: p.skill, level: p.level, source: { $ne: 'builtin' }, ...(p.chapter ? { chapter: p.chapter } : {}), ...(excludeIds.length ? { _id: { $nin: excludeIds } } : {}) };
      const rows = await Question.aggregate([{ $match: match }, { $sample: { size: (want - fresh.length) * 2 } }]);
      for (const r of rows) { if (reuse.length >= want - fresh.length) break; if (seen.has(key(r.text))) continue; seen.add(key(r.text)); reuse.push(r); }
    } catch (e) { console.error('Bank lookup failed:', e.message); }
  }

  let built = [];
  const missing = want - fresh.length - reuse.length;
  if (missing > 0) built = offlineQuestions({ skill: p.skill, level: p.level, chapter: p.chapter || '', difficulty: p.difficulty, count: missing, avoid: [...seen] });

  const notice = built.length || reuse.length
    ? (aiDown ? 'The AI is busy right now, so this test uses saved and built-in practice questions. Every question has its solution.' : 'Some questions come from saved and built-in practice sets.')
    : '';
  return { fresh: [...fresh, ...built], reuse, notice, aiDown };
}
