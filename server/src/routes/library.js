// Previous-year papers (last 10 years) and syllabus books, class 1 to 12.
// Student picks class > board > subject, pays through the platform's Razorpay, and then reads the files inside the app only.
// The admin sets the price and how many papers a price includes (Platform admin > Papers and books).
import { Router } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { auth, allow, w } from '../middleware/auth.js';
import { LibPack, LibItem, LibPurchase, LibAuto } from '../models/library.js';
import { askAI } from '../services/ai.js';
import { offlinePaper } from '../services/offline.js';
import { rz } from './billing.js';
import { LEVELS, SCHOOL } from '../data/curriculum.js';

const r = Router();
const DIR = process.env.LIBRARY_DIR ? path.resolve(process.env.LIBRARY_DIR) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../private/library');
fs.mkdirSync(DIR, { recursive: true });
export const BOARDS = ['CBSE', 'UP Board', 'ICSE / ISC', 'Bihar Board', 'MP Board', 'Rajasthan Board', 'Other State Board'];
const KIND = ['paper', 'book'];
const err = (res, s, m) => res.status(s).json({ error: m });
const thisYear = new Date().getFullYear();
const YEARS = Array.from({ length: 10 }, (_, i) => thisYear - i);
// Books are free and official, so students are sent straight to the publisher's own page.
// These are the defaults per board; the admin can paste an exact book / chapter link on any pack to override.
export const OFFICIAL = {
  'CBSE': 'https://ncert.nic.in/textbook.php',
  'UP Board': 'https://ncert.nic.in/textbook.php',
  'ICSE / ISC': 'https://cisce.org/',
  'Bihar Board': 'https://ncert.nic.in/textbook.php',
  'MP Board': 'https://ncert.nic.in/textbook.php',
  'Rajasthan Board': 'https://ncert.nic.in/textbook.php',
  'Other State Board': 'https://ncert.nic.in/textbook.php',
};
const okUrl = (u) => /^https?:\/\/[^\s]+$/i.test(String(u || '').trim());
const BUYERS = ['student', 'learner', 'staff', 'institution'];

const owns = async (userId, pack) => pack.kind === 'book' || !pack.price || !!(await LibPurchase.exists({ user: userId, pack: pack._id, status: 'paid' }));
// papers: only the latest N years that the admin allowed for this price
async function visibleItems(pack) {
  const all = await LibItem.find({ pack: pack._id }).sort({ year: -1, createdAt: -1 }).lean();
  if (pack.kind !== 'paper') return all;
  const years = [...new Set(all.map((i) => i.year))].slice(0, pack.paperCount);
  return all.filter((i) => years.includes(i.year));
}
const card = async (p, userId) => {
  const n = await LibItem.countDocuments({ pack: p._id });
  const shown = p.kind === 'paper' ? Math.min(n, p.paperCount) : n;
  return { _id: p._id, kind: p.kind, board: p.board, classLevel: p.classLevel, subject: p.subject, title: p.title || `${p.subject}, ${p.classLevel} (${p.board})`, price: p.kind === 'book' ? 0 : p.price, link: p.kind === 'book' ? (p.link || OFFICIAL[p.board] || '') : undefined, paperCount: p.paperCount, items: n, shown, active: p.active, owned: p.kind === 'book' ? true : userId ? await owns(userId, p) : !p.price };
};

// ---------- public: what is on sale ----------
r.get('/meta', (req, res) => {
  const classes = Object.keys(SCHOOL);
  res.json({ boards: BOARDS, official: OFFICIAL, classes, subjects: Object.fromEntries(classes.map((c) => [c, Object.keys(LEVELS[c] || {})])), years: YEARS });
});

// optional sign in: if a token is sent we also say which packs the person already owns
const soft = (req, res, next) => (req.headers.authorization ? auth(req, res, next) : next());
r.get('/packs', soft, w(async (req, res) => {
  const { kind, board, classLevel, subject } = req.query, q = { active: true };
  if (KIND.includes(kind)) q.kind = kind; if (board) q.board = board; if (classLevel) q.classLevel = classLevel; if (subject) q.subject = subject;
  const list = await LibPack.find(q).sort('classLevel subject').lean();
  res.json(await Promise.all(list.map((p) => card(p, req.user?._id))));
}));

r.get('/mine', auth, w(async (req, res) => {
  const paid = await LibPurchase.find({ user: req.user._id, status: 'paid' }).select('pack').lean();
  const free = await LibPack.find({ active: true, price: 0 }).lean();
  const mine = await LibPack.find({ _id: { $in: paid.map((x) => x.pack) } }).lean();
  const seen = new Set(); const out = [];
  for (const p of [...mine, ...free]) if (!seen.has(String(p._id))) { seen.add(String(p._id)); out.push(await card(p, req.user._id)); }
  res.json(out);
}));

// list of files of a pack: only for people who paid (or free packs)
r.get('/packs/:id/items', auth, w(async (req, res) => {
  const p = await LibPack.findById(req.params.id).lean();
  if (!p || (!p.active && req.user.role !== 'superadmin')) return err(res, 404, 'Not found');
  if (req.user.role !== 'superadmin' && !(await owns(req.user._id, p))) return err(res, 402, 'Please pay to open this.');
  res.json((await visibleItems(p)).map((i) => ({ _id: i._id, title: i.title, year: i.year, examType: i.examType, pages: i.pages })));
}));

// The file bytes. Needs sign in + purchase. Never a public link, never cached, shown by our viewer only.
r.get('/items/:id/file', auth, w(async (req, res) => {
  const it = await LibItem.findById(req.params.id).lean(), p = it && (await LibPack.findById(it.pack).lean());
  if (!it || !p) return err(res, 404, 'Not found');
  if (req.user.role !== 'superadmin') {
    if (!p.active || !(await owns(req.user._id, p))) return err(res, 402, 'Please pay to open this.');
    if (!(await visibleItems(p)).some((x) => String(x._id) === String(it._id))) return err(res, 403, 'This file is not part of your pack.');
  }
  const f = path.join(DIR, path.basename(it.file || ''));
  if (!it.file || !fs.existsSync(f)) return err(res, 404, 'File missing');
  res.set({ 'Content-Type': 'application/pdf', 'Cache-Control': 'no-store, private', 'Content-Disposition': 'inline', 'X-Content-Type-Options': 'nosniff' });
  fs.createReadStream(f).pipe(res);
}));

// ---------- payment (Razorpay of the platform admin) ----------
r.post('/order', auth, allow(...BUYERS), w(async (req, res) => {
  const p = await LibPack.findOne({ _id: req.body.packId, active: true }).lean();
  if (!p) return err(res, 404, 'This pack is not available');
  if (!p.price) return err(res, 400, 'This pack is free, no payment needed');
  if (await owns(req.user._id, p)) return err(res, 400, 'You have already bought this.');
  const { id, secret } = rz();
  if (!id || !secret) return err(res, 400, 'Online payment is not set up by the admin yet');
  // Same person + same pack + still open order from the last 15 minutes: reuse it, never make a second one
  const open = await LibPurchase.findOne({ user: req.user._id, pack: p._id, status: 'created', amount: p.price, createdAt: { $gt: new Date(Date.now() - 15 * 60000) } });
  if (open) return res.json({ orderId: open.orderId, amount: p.price * 100, currency: 'INR', keyId: id, label: p.title || p.subject });
  const o = await (await fetch('https://api.razorpay.com/v1/orders', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + Buffer.from(`${id}:${secret}`).toString('base64') },
    body: JSON.stringify({ amount: p.price * 100, currency: 'INR', receipt: 'lib_' + Date.now(), notes: { buyer: req.user.name, pack: String(p._id) } }) })).json();
  if (!o.id) return err(res, 502, o.error?.description || 'Razorpay could not create the order');
  await LibPurchase.create({ user: req.user._id, pack: p._id, amount: p.price, orderId: o.id });
  res.json({ orderId: o.id, amount: p.price * 100, currency: 'INR', keyId: id, label: p.title || p.subject });
}));

r.post('/verify', auth, w(async (req, res) => {
  const { orderId, paymentId, signature } = req.body, pu = await LibPurchase.findOne({ orderId: String(orderId), user: req.user._id });
  if (!pu) return err(res, 404, 'Order not found');
  if (pu.status === 'paid') return res.json({ ok: true, packId: pu.pack });
  const good = crypto.createHmac('sha256', rz().secret || '').update(`${orderId}|${paymentId}`).digest('hex');
  if (good.length !== String(signature).length || !crypto.timingSafeEqual(Buffer.from(good), Buffer.from(String(signature)))) return err(res, 400, 'Payment could not be verified');
  Object.assign(pu, { status: 'paid', paymentId: String(paymentId) }); await pu.save();
  res.json({ ok: true, packId: pu.pack });
}));


// ---------- AUTO sample papers: no upload, no payment. The AI writes a full paper + answer key at the exact class level ----------
// Free plan uses the standard AI, Paid plan uses the premium AI. If the AI is busy, the built-in paper maker still gives a full paper. Limit per person per 24 hours: AUTO_PAPER_FREE_PER_DAY (3) / AUTO_PAPER_PAID_PER_DAY (15).
const parseJson = (t) => { const c = String(t).replace(/```json|```/g, '').trim(); try { return JSON.parse(c); } catch { return JSON.parse(c.slice(c.indexOf('{'), c.lastIndexOf('}') + 1)); } };
r.post('/auto-paper', auth, w(async (req, res) => {
  const { board, classLevel, subject } = req.body, marks = [20, 40, 80].includes(Number(req.body.marks)) ? Number(req.body.marks) : 40;
  if (!BOARDS.includes(board) || !SCHOOL[classLevel] || !Object.keys(LEVELS[classLevel] || {}).includes(subject)) return err(res, 400, 'Choose board, class and subject from the list');
  const premium = req.user.plan === 'premium', cap = premium ? Number(process.env.AUTO_PAPER_PAID_PER_DAY) || 15 : Number(process.env.AUTO_PAPER_FREE_PER_DAY) || 3;
  if ((await LibAuto.countDocuments({ user: req.user._id, provider: { $ne: 'builtin' }, createdAt: { $gt: new Date(Date.now() - 864e5) } })) >= cap) return err(res, 429, `You can make ${cap} sample papers in 24 hours${premium ? '' : '. The Paid plan allows more'}. Try again later.`);
  const chapters = (LEVELS[classLevel][subject] || []).join(', ');
  const prompt = `Write one complete sample question paper for ${classLevel} ${subject} in the style of the ${board} annual exam. Total marks ${marks}. Use ONLY ${classLevel} syllabus (chapters: ${chapters || 'standard syllabus'}). Never use topics from higher classes. Seed ${Math.random().toString(36).slice(2, 8)}.
Sections: A (1 mark MCQs), B (short answers, 2-3 marks), C (long answers, 4-5 marks), and a case/application question if the subject suits it. Marks must add up to exactly ${marks}.
Return ONLY JSON: {"title":"","durationMinutes":0,"instructions":[""],"sections":[{"name":"Section A","marksEach":1,"questions":[{"q":"","options":["","","",""],"marks":1}]}],"answers":[{"ref":"A1","answer":"short worked answer or correct option"}]}. "options" only for MCQs. "ref" is section letter + question number.`;
  const okPaper = (d) => {
    if (!d || !Array.isArray(d.sections) || !d.sections.length || !d.sections.every((x) => x && Array.isArray(x.questions) && x.questions.length)) return false;
    d.sections.forEach((x, i) => { x.name = String(x.name || `Section ${'ABCDEF'[i] || i + 1}`); x.questions = x.questions.filter((q) => q && q.q).map((q) => ({ ...q, q: String(q.q), options: Array.isArray(q.options) ? q.options.map(String) : undefined })); });
    return d.sections.every((x) => x.questions.length);
  };
  let data, provider = '', notice = '';
  for (let t = 0; t < 2 && !data; t++) {   // two tries with the AI, then the built-in paper maker. A paper is always made.
    try {
      const a = await askAI({ system: 'You are a senior Indian school-board paper setter. You reply with valid JSON only.', messages: [{ role: 'user', content: prompt }], premium, max: marks === 80 ? 10000 : 7000, json: true, ms: 90000 });
      const d = parseJson(a.text);
      if (okPaper(d)) { if (!Array.isArray(d.answers)) d.answers = []; data = d; provider = a.provider === 'claude' ? 'premium' : 'standard'; }
    } catch (e) { console.error('Sample paper: AI attempt failed:', e.detail || e.message); }
  }
  if (!data) { data = offlinePaper({ board, classLevel, subject, marks }); provider = 'builtin'; notice = 'The AI is busy right now, so this paper was prepared by our built-in paper maker. Descriptive answers point to the textbook chapter. Try again later for a fully AI-written paper.'; }
  const doc = await LibAuto.create({ user: req.user._id, board, classLevel, subject, totalMarks: marks, provider, data });
  res.json({ _id: doc._id, board, classLevel, subject, totalMarks: marks, provider: doc.provider, notice, data });
}));
r.get('/auto-paper/mine', auth, w(async (req, res) => res.json(await LibAuto.find({ user: req.user._id }).sort('-createdAt').limit(30).select('board classLevel subject totalMarks provider createdAt').lean())));
r.get('/auto-paper/:id', auth, w(async (req, res) => {
  const d = await LibAuto.findOne({ _id: req.params.id, ...(req.user.role === 'superadmin' ? {} : { user: req.user._id }) }).lean();
  d ? res.json(d) : err(res, 404, 'Not found');
}));

// ---------- platform admin: prices, counts, uploads ----------
const sa = [auth, allow('superadmin')];
r.get('/admin/packs', ...sa, w(async (req, res) => {
  const list = await LibPack.find().sort('kind classLevel subject').lean(), sold = await LibPurchase.aggregate([{ $match: { status: 'paid' } }, { $group: { _id: '$pack', n: { $sum: 1 }, amt: { $sum: '$amount' } } }]);
  const m = Object.fromEntries(sold.map((s) => [String(s._id), s]));
  res.json(await Promise.all(list.map(async (p) => ({ ...(await card(p)), sold: m[String(p._id)]?.n || 0, earned: m[String(p._id)]?.amt || 0 }))));
}));
const clean = (b) => {
  const o = {};
  if (b.kind !== undefined) { if (!KIND.includes(b.kind)) throw Object.assign(new Error('Choose papers or books'), { status: 400 }); o.kind = b.kind; }
  for (const k of ['board', 'classLevel', 'subject']) if (b[k] !== undefined) o[k] = String(b[k]).trim();
  if (o.board && !BOARDS.includes(o.board)) throw Object.assign(new Error('Unknown board'), { status: 400 });
  if (o.classLevel && !SCHOOL[o.classLevel]) throw Object.assign(new Error('Unknown class'), { status: 400 });
  if (b.title !== undefined) o.title = String(b.title).slice(0, 120);
  if (b.link !== undefined) { const l = String(b.link).trim(); if (l && !okUrl(l)) throw Object.assign(new Error('Paste a full link starting with https://'), { status: 400 }); o.link = l; }
  if (b.price !== undefined) o.price = Math.max(0, Math.round(Number(b.price) || 0));
  if (b.paperCount !== undefined) o.paperCount = Math.min(10, Math.max(1, Math.round(Number(b.paperCount) || 1)));
  if (b.active !== undefined) o.active = !!b.active;
  if (o.kind === 'book') o.price = 0;                    // books are always free
  return o;
};
const wrapE = (f) => w(async (req, res) => { try { await f(req, res); } catch (e) { if (e.code === 11000) return err(res, 400, 'A pack for this board, class and subject already exists. Edit that one.'); if (e.status) return err(res, e.status, e.message); throw e; } });
r.post('/admin/packs', ...sa, wrapE(async (req, res) => {
  const o = clean(req.body);
  if (!o.kind || !o.board || !o.classLevel || !o.subject) return err(res, 400, 'Choose type, board, class and subject');
  if (!Object.keys(LEVELS[o.classLevel] || {}).includes(o.subject)) return err(res, 400, 'This subject is not in that class');
  res.json(await LibPack.create(o));
}));
r.put('/admin/packs/:id', ...sa, wrapE(async (req, res) => {
  const { kind, board, classLevel, subject, ...rest } = clean(req.body), cur = await LibPack.findById(req.params.id).lean();
  if (cur?.kind === 'book') rest.price = 0;
  const p = cur && await LibPack.findByIdAndUpdate(req.params.id, rest, { new: true });
  p ? res.json(p) : err(res, 404, 'Not found');
}));
// One link for many books: every book pack of a board (optionally one class) gets the same official page.
r.post('/admin/books/bulk-link', ...sa, wrapE(async (req, res) => {
  const { board, classLevel, link } = req.body || {};
  if (!okUrl(link)) return err(res, 400, 'Paste a full link starting with https://');
  const q = { kind: 'book' }; if (board) q.board = board; if (classLevel) q.classLevel = classLevel;
  const r2 = await LibPack.updateMany(q, { link: String(link).trim() });
  res.json({ ok: true, updated: r2.modifiedCount ?? r2.nModified ?? 0 });
}));
r.delete('/admin/packs/:id', ...sa, w(async (req, res) => {
  if (await LibPurchase.exists({ pack: req.params.id, status: 'paid' })) return err(res, 400, 'Someone has bought this pack, so it cannot be deleted. Switch it off instead.');
  const items = await LibItem.find({ pack: req.params.id }).lean();
  items.forEach((i) => fs.rm(path.join(DIR, path.basename(i.file || '')), () => {}));
  await LibItem.deleteMany({ pack: req.params.id }); await LibPack.deleteOne({ _id: req.params.id }); res.json({ ok: true });
}));
r.get('/admin/packs/:id/items', ...sa, w(async (req, res) => res.json(await LibItem.find({ pack: req.params.id }).sort({ year: -1, createdAt: -1 }).select('-file').lean())));
// Raw PDF body (not JSON): index.js mounts express.raw on this path. Title, year, exam type come in the query.
r.post('/admin/packs/:id/items', ...sa, wrapE(async (req, res) => {
  const p = await LibPack.findById(req.params.id).lean(); if (!p) return err(res, 404, 'Pack not found');
  const buf = req.body;
  if (!Buffer.isBuffer(buf) || buf.length < 100 || buf.subarray(0, 5).toString() !== '%PDF-') return err(res, 400, 'Upload a PDF file');
  const title = String(req.query.title || '').trim().slice(0, 140); if (!title) return err(res, 400, 'Give the file a title');
  let year; if (p.kind === 'paper') { year = Number(req.query.year); if (!YEARS.includes(year)) return err(res, 400, `Choose a year from ${YEARS[YEARS.length - 1]} to ${YEARS[0]}`); }
  if (p.kind === 'paper' && await LibItem.exists({ pack: p._id, title, year })) return err(res, 409, `"${title}" (${year}) is already uploaded`);
  const file = crypto.randomBytes(16).toString('hex') + '.pdf';
  await fs.promises.writeFile(path.join(DIR, file), buf);
  const pages = (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length || undefined;
  res.json(await LibItem.create({ pack: p._id, title, year, examType: String(req.query.examType || '').slice(0, 40), file, size: buf.length, pages }));
}));
r.delete('/admin/items/:id', ...sa, w(async (req, res) => {
  const it = await LibItem.findByIdAndDelete(req.params.id); if (it?.file) fs.rm(path.join(DIR, path.basename(it.file)), () => {});
  res.json({ ok: true });
}));
r.get('/admin/sales', ...sa, w(async (req, res) => {
  const rows = await LibPurchase.find({ status: 'paid' }).sort('-createdAt').limit(300).lean();
  const [ps, us] = await Promise.all([LibPack.find({ _id: { $in: rows.map((x) => x.pack) } }).lean(), (await import('../models/index.js')).User.find({ _id: { $in: rows.map((x) => x.user) } }).select('name email').lean()]);
  const P = Object.fromEntries(ps.map((x) => [String(x._id), x])), U = Object.fromEntries(us.map((x) => [String(x._id), x]));
  res.json(rows.map((x) => ({ _id: x._id, at: x.createdAt, who: U[String(x.user)]?.name, email: U[String(x.user)]?.email, pack: P[String(x.pack)]?.title || `${P[String(x.pack)]?.subject} ${P[String(x.pack)]?.classLevel}`, kind: P[String(x.pack)]?.kind, amount: x.amount, paymentId: x.paymentId })));
}));
export default r;
