// AI for questions and for the website assistant.
// Providers: Gemini (Google), ChatGPT (OpenAI) and Claude (Anthropic). Each call has a time limit and a fallback,
// so nothing ever hangs. Add any of the keys in server/.env; the app uses whatever is available.
//   Free plan : AI_FREE_ORDER  (default gemini,openai)
//   Paid plan : Claude only (AI_PAID_FALLBACK=1 lets the free engines help when Claude is down)
// Questions are published live (no approval step).
import { LEVELS } from '../data/curriculum.js';

const KEYS = { gemini: 'GEMINI_API_KEY', openai: 'OPENAI_API_KEY', claude: 'ANTHROPIC_API_KEY' };
export const hasKey = (p) => !!process.env[KEYS[p]];
export const availableProviders = () => Object.keys(KEYS).filter(hasKey);
const order = (premium, prefer) => {
  // RULE: Free plan = Gemini or ChatGPT. Paid plan = Claude only.
  // If Claude is down and AI_PAID_FALLBACK=1 (default), a paid user is served by the free engines so nothing ever stops.
  const free = (process.env.AI_FREE_ORDER || 'gemini,openai').split(',').map((x) => x.trim().toLowerCase()).filter((x) => x === 'gemini' || x === 'openai');
  const list = premium ? ['claude', ...(process.env.AI_PAID_FALLBACK === '0' ? [] : free)] : free;
  return [...new Set(list)].filter(hasKey);
};

// fetch with a hard time limit
async function post(url, headers, body, ms) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body), signal: ctl.signal });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error?.message || (typeof d.error === 'string' ? d.error : '') || `AI request failed (${r.status})`);
    return d;
  } catch (e) { throw new Error(e.name === 'AbortError' ? 'AI took too long' : e.message); }
  finally { clearTimeout(t); }
}

// One call to one provider. messages = [{role:'user'|'assistant', content}], returns plain text.
const CALL = {
  async gemini({ system, messages, max, json, ms }) {
    // Free tier limits are PER MODEL, so we try the main model first and then the backups. This multiplies the free quota.
    const models = [process.env.GEMINI_MODEL || 'gemini-3.8-flash', ...(process.env.GEMINI_FALLBACK_MODELS || 'gemini-3.6-flash,gemini-3.5-flash-lite').split(',')].map((m) => m.trim()).filter(Boolean);
    let lastErr;
    for (const model of [...new Set(models)]) {
      // Gemini 3.x / 4 use thinkingLevel, Gemini 2.5 uses thinkingBudget (answer fast, thinking is not needed here)
      const thinking = /gemini-(3|4)/.test(model) ? { thinkingLevel: 'low' } : { thinkingBudget: 0 };
      const body = (withThinking) => ({
        ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
        contents: messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
        generationConfig: { maxOutputTokens: max, ...(withThinking ? { thinkingConfig: thinking } : {}), ...(json ? { responseMimeType: 'application/json' } : {}) },
      });
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, hdr = { 'x-goog-api-key': process.env.GEMINI_API_KEY };
      try {
        let d;
        try { d = await post(url, hdr, body(true), ms); }
        catch (e) { if (/think/i.test(e.message)) d = await post(url, hdr, body(false), ms); else throw e; }   // a model that dislikes thinkingConfig: retry without it
        const t = d.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('');
        if (!t) throw new Error('empty answer from engine');
        return t;
      } catch (e) { lastErr = new Error(`${model}: ${e.message}`); }
    }
    throw lastErr;
  },
  async openai({ system, messages, max, json, ms }) {
    const model = process.env.OPENAI_MODEL || 'gpt-5.4-mini', g5 = /^(gpt-5|o\d)/.test(model);   // gpt-5 / o-series use different parameters
    const d = await post('https://api.openai.com/v1/chat/completions', { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, {
      model, messages: [...(system ? [{ role: 'system', content: system }] : []), ...messages],
      ...(g5 ? { max_completion_tokens: max * 3, reasoning_effort: process.env.OPENAI_REASONING || 'low' } : { max_tokens: max, temperature: 0.7 }),
      ...(json ? { response_format: { type: 'json_object' } } : {}),
    }, ms);
    const t = d.choices?.[0]?.message?.content;
    if (!t) throw new Error('empty answer from engine');
    return t;
  },
  async claude({ system, messages, max, ms, fast }) {
    const d = await post('https://api.anthropic.com/v1/messages', { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' }, {
      model: (fast && process.env.CLAUDE_FAST_MODEL) || process.env.CLAUDE_MODEL || 'claude-haiku-5-5', max_tokens: max, ...(system ? { system } : {}), messages,
    }, ms);
    const t = (d.content || []).map((c) => c.text || '').join('');
    if (!t) throw new Error('empty answer from engine');
    return t;
  },
};

// Engines that failed for a reason that will not fix itself in seconds (wrong key, no credit) are skipped for a while,
// so every request is fast and a broken engine never slows the working ones. Busy / rate-limited engines are skipped only briefly.
const DEAD = new Map();
const HARD = /api key|api_key|x-api-key|unauthor|forbidden|permission|credit|billing|insufficient|invalid.*key|key.*invalid|disabled|not been used|suspended|authentication/i;
const SOFT = /429|quota|rate.?limit|exhausted|overload|unavailable|503|502|500|too long|timeout|empty answer/i;
const mark = (p, msg) => { const m = String(msg); if (HARD.test(m)) DEAD.set(p, Date.now() + 10 * 60000); else if (SOFT.test(m)) DEAD.set(p, Date.now() + 40000); };
const alive = (p) => (DEAD.get(p) || 0) < Date.now();
export const engineStatus = () => Object.fromEntries(Object.keys(KEYS).map((p) => [p, !hasKey(p) ? 'no key' : alive(p) ? 'ready' : 'paused']));

// Tries the engines in order until one answers. Never waits longer than `ms` per engine.
// The error carries a plain message for the person and the full technical reasons in `.detail` (also printed in the server log).
export async function askAI({ system, messages, premium = false, prefer, max = 600, json = false, ms = 12000, fast = false }) {
  const all = order(premium, prefer), list = all.filter(alive);
  const fails = [];
  if (all.length && !list.length) { const e = new Error('The AI is busy right now. Please try again in a moment.'); e.detail = `all engines are paused after recent failures (${all.join(', ')}); they are tried again automatically`; throw e; }   // fail fast: the app switches to saved / built-in questions at once
  if (!list.length) { const e = new Error('The AI service is not set up yet.'); e.detail = 'No AI key is set in server/.env (GEMINI_API_KEY, OPENAI_API_KEY or ANTHROPIC_API_KEY)'; console.error('AI:', e.detail); throw e; }
  for (const p of list) {
    try { const text = await CALL[p]({ system, messages, max, json, ms, fast }); DEAD.delete(p); return { text, provider: p }; }
    catch (e) { fails.push(`${p}: ${String(e.message).slice(0, 200)}`); mark(p, e.message); console.error(`AI engine "${p}" failed:`, e.message); }
  }
  const e = new Error('The AI is busy right now. Please try again in a moment.');
  e.detail = fails.join(' | ');
  throw e;
}

// ---------------- question writing ----------------
const basis = (level = '', subject = '', chapter = '') => {
  const ch = chapter ? `Chapter: "${chapter}". ` : 'Spread questions across the whole school syllabus of the subject for this class. ';
  if (/class\s*\d+/i.test(level))
    return `${ch}Questions must match EXACTLY the level of ${level} students: the chapter concepts, terminology, solved-example and exercise style of the standard ${level} ${subject} school textbook (CBSE, ICSE and UP Board compatible), with some application problems. Use only ${level} topics, language and difficulty. Never use concepts taught in higher classes, never go below this class.`;
  return `${ch}Questions must follow the standard university textbooks for ${subject} in ${level}, at semester-exam level.`;
};
const prompt = ({ skill, level, chapter, difficulty, count, avoid = [] }) => `Create exactly ${count} multiple-choice questions for ${level}, subject ${skill}. Difficulty: ${difficulty}. Make them different from each other and from any other set you might write (vary topics, numbers and wording; random seed ${Math.random().toString(36).slice(2, 8)}).
${basis(level, skill, chapter)}
Rules: exactly 4 options, exactly one correct answer, no repeated concepts, numerical questions must be solvable by hand.
"steps" is the solution written the way a good student writes it in an exam notebook: an array of SHORT lines, one idea per line, never one long paragraph. Order of the lines:
  "Given: …" (what the question tells us), "To find: …", "Formula: …" (only if a formula or law is used), then "Step 1: …", "Step 2: …", "Step 3: …" (show every calculation on its own line with the numbers put in, for example "Step 2: Put x = 2, so 4 − 10 + k = 0"), optionally "Check: …", and the LAST line must be "Answer: …" naming the correct option text.
  For theory questions use "Concept: …", then "Step 1: …" reasoning lines, then "Answer: …". Each line at most 25 words. Do not put the words "Step" or labels twice in one line.
${avoid.length ? `Do NOT repeat these questions: ${avoid.slice(0, 12).map((a) => `"${a.slice(0, 60)}"`).join('; ')}.` : ''}
Return ONLY JSON, no markdown: {"questions":[{"text":"","options":["","","",""],"answerIndex":0,"steps":["Given: …","Step 1: …","Answer: …"]}]}`;

const parse = (t) => {
  const clean = t.replace(/```json|```/g, '').trim();
  let d; try { d = JSON.parse(clean); } catch { const a = clean.indexOf('['), b = clean.lastIndexOf(']'); d = JSON.parse(clean.slice(a, b + 1)); }
  return Array.isArray(d) ? d : d.questions || [];
};

// The solution is stored as lines separated by \n (so it shows as steps). If the AI sent a single paragraph, split it into sentences.
export const toSteps = (x) => {
  const lines = Array.isArray(x.steps) && x.steps.length ? x.steps : String(x.explanation || '').split(/\n+|(?<=[.!?])\s+(?=[A-Z0-9(])/);
  return lines.map((l) => String(l).replace(/\s+/g, ' ').trim()).filter(Boolean);
};

// Writes about `count` questions FAST: small batches written at the same time, each batch retried once on another provider.
// Asks for exactly what is needed (no hidden extras), so 10 means 10 and 50 means 50.
export async function generateQuestions(p, plan, engine) {
  const premium = plan === 'premium';
  const prefer = undefined;
  const size = p.count <= 10 ? p.count : 5;                          // small batches finish sooner, and run in parallel
  const sizes = []; for (let left = p.count; left > 0; left -= size) sizes.push(Math.min(size, left));
  const used = new Set();
  const one = async (n, i) => {
    const req = { system: 'You write exam-quality multiple-choice questions for Indian students. You reply with valid JSON only.', messages: [{ role: 'user', content: prompt({ ...p, count: n }) }], premium, prefer, max: 700 + n * 520, json: true, ms: 45000 };
    try { const a = await askAI(req); used.add(a.provider); return parse(a.text); }
    catch { const a = await askAI({ ...req, prefer: undefined }); used.add(a.provider); return parse(a.text); }   // one more try
  };
  const results = await Promise.allSettled(sizes.map(one));
  const ok = results.filter((r) => r.status === 'fulfilled').flatMap((r) => r.value);
  if (!ok.length) throw results.find((r) => r.status === 'rejected')?.reason || new Error('AI could not write questions');
  const seen = new Set();
  const provider = used.size === 1 ? [...used][0] : 'mixed';
  return ok
    .filter((q) => q.text && Array.isArray(q.options) && q.options.length === 4 && Number.isInteger(q.answerIndex) && q.answerIndex >= 0 && q.answerIndex < 4)
    .filter((q) => { const k = q.text.toLowerCase().replace(/\W+/g, ' ').trim(); if (seen.has(k)) return false; seen.add(k); return true; })
    .map(({ steps, ...q }) => ({ ...q, explanation: toSteps({ steps, explanation: q.explanation }).join('\n'), skill: p.skill, chapter: p.chapter || '', level: p.level, difficulty: p.difficulty, source: provider === 'claude' ? 'premium' : 'standard', status: 'approved' }));
}
export const knownLevel = (l) => !!LEVELS[l];
