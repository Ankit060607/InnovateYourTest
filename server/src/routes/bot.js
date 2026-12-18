// Website AI assistant (bottom-right chat). Free users get the standard AI, paid colleges get the premium AI (faster, better answers).
// When someone asks for support, the college admin's and the platform admin's contact numbers are shown.
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User } from '../models/index.js';
import { Institution } from '../models/erp.js';
import { w } from '../middleware/auth.js';
import { getPlans } from './billing.js';
import { KNOWLEDGE, FAQ_BASIC } from '../data/siteKnowledge.js';
import { askAI } from '../services/ai.js';
const r = Router();
const adminContact = () => ({ email: process.env.ADMIN_EMAIL || '', phone: process.env.ADMIN_WHATSAPP || process.env.ADMIN_PHONE || '' });
async function viewer(req) {
  try {
    const t = (req.headers.authorization || '').replace('Bearer ', '');
    if (!t) return null;
    return await User.findById(jwt.verify(t, process.env.JWT_SECRET).id).select('name role institutionId plan planExpiry');
  } catch { return null; }
}
async function collegeContact(id) {
  if (!id || !mongoose.isValidObjectId(id)) return null;
  const [i, a] = await Promise.all([Institution.findById(id).select('name plan planExpiry').lean(), User.findOne({ institutionId: id, role: 'institution' }).select('name email whatsapp').lean()]);
  if (!i || !a) return null;
  return { name: i.name, admin: a.name, phone: a.whatsapp, email: a.email, premium: i.plan === 'premium' && !!i.planExpiry && new Date(i.planExpiry) > new Date() };
}
r.get('/contact', w(async (req, res) => { const v = await viewer(req); res.json({ admin: adminContact(), college: await collegeContact(v?.institutionId || req.query.institutionId) }); }));

const SUPPORT = /support|help|contact|call|phone|number|mobile|whatsapp|admin|complain|problem|issue|baat|sampark|madad|नंबर|संपर्क|मदद|सहायता|talk to a person/i;
// short messages that only want the contact numbers are answered at once, without waiting for any AI
const INSTANT_SUPPORT = /(support|contact|phone|number|whatsapp|talk to a person|call|sampark|नंबर|संपर्क|मदद|सहायता)/i;
const GENERATE = /(generate|create|make|banao|bana do|likho|write).{0,40}(question|test|paper|mcq|quiz)|(question|test|paper|mcq|quiz).{0,40}(generate|premium)|premium.{0,30}(question|test)/i;
const planLine = (plans) => plans.map((p) => `${p.label}: Rs ${p.price}${p.months > 1 ? ` (about Rs ${Math.round(p.price / p.months)} per month)` : ''}`).join('; ');
const livePlans = async () => (await getPlans()).filter((p) => p.enabled && p.price > 0);

const SYSTEM = (c, a, plans, who) => `You are the official assistant of InnovateYourTest. Answer ONLY from the KNOWLEDGE below and the live PRICES. Be correct and specific. If something is not in the knowledge, say you are not sure and offer the support contacts instead. Never invent features, prices, discounts or dates.
Reply in the language the user writes (Hindi, English or Hinglish in Roman letters). Keep answers short and clear: at most 6 short lines, use simple steps when the user asks "how".

KNOWLEDGE:
${KNOWLEDGE}
LIVE PRICES (Paid plan, set by the platform admin, in Indian rupees): ${plans.length ? planLine(plans) : 'not published yet, tell the user to check the Pricing page or contact the admin'}.
ABOUT THE PERSON ASKING: ${who.loggedIn ? `logged in as ${who.role}, plan ${who.premium ? 'PAID' : 'FREE'}` : 'not logged in'}.
Premium AI question writing needs a Paid plan and payment is taken before generating. If a Free user asks to generate questions with the Premium AI or asks for premium help, tell them to pay for a plan first and mention the prices.
If the user needs a human: platform admin ${a.phone ? '+' + a.phone : 'n/a'} ${a.email || ''}${c ? `; college admin ${c.admin} of ${c.name}: ${c.phone ? '+' + c.phone : 'n/a'} ${c.email || ''}` : ''}.`;

// the available AI engines, each with a time limit and a backup. Never hangs.
async function ask(msgs, sys, premium) {
  const { text, provider } = await askAI({ system: sys, messages: msgs, premium, max: 450, ms: 9000, fast: true });
  return { reply: text.trim(), provider };
}

const hits = new Map();
r.post('/chat', w(async (req, res) => {
  const now = Date.now(), h = (hits.get(req.ip) || []).filter((t) => now - t < 60000);
  if (h.length >= 30) return res.status(429).json({ error: 'Too many messages. Please wait a minute.' });
  hits.set(req.ip, [...h, now]);
  const msgs = (req.body.messages || []).slice(-10).map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '').slice(0, 800) })).filter((m) => m.content);
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  for (let i = msgs.length - 1; i > 0; i--) if (msgs[i].role === msgs[i - 1].role) { msgs[i - 1].content += '\n' + msgs[i].content; msgs.splice(i, 1); }   // providers need alternating roles
  const last = msgs.at(-1);
  if (!last || last.role !== 'user') return res.status(400).json({ error: 'Type a message' });
  const v = await viewer(req), college = await collegeContact(v?.institutionId || req.body.institutionId), admin = adminContact(), plans = await livePlans();
  const premium = !!college?.premium || v?.plan === 'premium' && !!v?.planExpiry && new Date(v.planExpiry) > new Date();
  const needHelp = SUPPORT.test(last.content), wantsGen = GENERATE.test(last.content);
  const actions = [];
  let out;
  const instantHelp = needHelp && INSTANT_SUPPORT.test(last.content) && last.content.length < 90 && !/\b(how|kaise|why|kyun|kyu)\b/i.test(last.content);
  if (instantHelp) {
    out = { provider: 'instant', reply: 'Here are the contact details. Call or WhatsApp us, we will help you.' };
  } else if (wantsGen && !premium) {   // payment first, nothing is generated yet
    out = { provider: 'gate', reply: `Premium AI se questions generate karne ke liye pehle Paid plan lena hoga. Payment ke baad hi generate hoga.${plans.length ? `\nPlans: ${planLine(plans)}.` : ''}\nFree plan me bhi practice tests milte hain (AI).` };
    actions.push({ label: 'See plans and pay', to: v ? (v.role === 'institution' ? '/upgrade' : '/pricing') : '/pricing' });
  } else {
    try { out = await ask(msgs, SYSTEM(college, admin, plans, { loggedIn: !!v, role: v?.role, premium }), premium); }
    catch {
      const hit = FAQ_BASIC.find(([re]) => re.test(last.content))?.[1];
      let reply = hit === 'PLANS' ? (plans.length ? `Free plan: ₹0. Paid plan (Premium AI, faster answers, priority support):\n${plans.map((p) => `• ${p.label}: ₹${p.price}`).join('\n')}` : 'Free plan is available. Paid plans will be published soon, see the Pricing page.')
        : hit === 'GENERATE' ? 'Premium AI se questions generate karne ke liye pehle Paid plan lena hoga.' : hit === 'PAY' ? 'Open the Pricing page, choose a duration and pay with Razorpay (UPI, card or netbanking). The plan starts right after payment.' : hit;
      out = { provider: 'basic', reply: reply || (needHelp ? 'Here are the contact details of our team.' : 'I can help with tests, plans and prices, registration, login, attendance, marks, fees, chat and support. Ask me anything, or tap “Talk to a person”.') };
    }
    if (/price|plan|paid|pay|upgrade|kitna|kimat|subscription/i.test(last.content)) actions.push({ label: 'See plans and pay', to: v ? (v.role === 'institution' ? '/upgrade' : '/pricing') : '/pricing' });
  }
  res.json({ ...out, actions, contacts: needHelp ? { admin, college: college && { name: college.name, admin: college.admin, phone: college.phone, email: college.email } } : null, loggedIn: !!v });
}));
export default r;
