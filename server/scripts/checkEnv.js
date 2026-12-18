// Tests every setting in server/.env and tells you in plain words what is wrong.  Run:  node scripts/checkEnv.js
// Secrets are never printed. Safe to run any number of times.
import '../src/env.js';
import mongoose from 'mongoose';

const E = process.env, res = [];
const ok = (n, t = '') => res.push(['OK  ', n, t]), bad = (n, t) => res.push(['FAIL', n, t]), skip = (n, t) => res.push(['SKIP', n, t]);
const empty = (v) => !v || /PASTE|REPLACE|change-me|XXXX/i.test(v);
const get = async (url, headers = {}) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); try { const r = await fetch(url, { headers, signal: c.signal }); return { r, d: await r.json().catch(() => ({})) }; } finally { clearTimeout(t); } };

// 1. basics
for (const k of ['JWT_SECRET', 'ENC_KEY']) empty(E[k]) ? bad(k, 'is empty') : ok(k);
/^[0-9a-f]{64}$/i.test(E.ENC_KEY || '') ? ok('ENC_KEY format') : bad('ENC_KEY format', 'must be exactly 64 letters/numbers (0-9, a-f). Make one: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"');
empty(E.SITE_URL) || !/^https?:\/\//.test(E.SITE_URL) ? bad('SITE_URL', 'still the placeholder. Put your real website, e.g. https://yourdomain.com (or http://localhost:5173 while testing)') : ok('SITE_URL', E.SITE_URL);
E.NODE_ENV === 'production' ? ok('NODE_ENV', 'production') : skip('NODE_ENV', `is "${E.NODE_ENV}". On the live server set NODE_ENV=production`);

// 2. database
try {
  await mongoose.connect(E.MONGO_URI || '', { serverSelectionTimeoutMS: 9000 });
  ok('MongoDB', 'connected'); await mongoose.disconnect();
} catch (e) {
  const m = String(e.message);
  bad('MongoDB', /auth/i.test(m) ? 'wrong username or password in MONGO_URI (reset it in Atlas > Database Access; use only letters and numbers)'
    : /ENOTFOUND|querySrv/i.test(m) ? 'cluster address is wrong or the internet is off'
    : /whitelist|IP|timed out|ECONNREFUSED|selection/i.test(m) ? 'Atlas is blocking this computer/server. Atlas > Network Access > Add IP Address (Allow access from anywhere 0.0.0.0/0 for now)'
    : m.slice(0, 160));
}

// 3. AI engines
if (empty(E.GEMINI_API_KEY)) skip('Gemini', 'no key'); else {
  try {
    const { r, d } = await get(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(E.GEMINI_MODEL || 'gemini-3.8-flash')}?key=${E.GEMINI_API_KEY}`);
    r.ok ? ok('Gemini', `key and model "${E.GEMINI_MODEL}" work`)
      : bad('Gemini', r.status === 404 ? `model name "${E.GEMINI_MODEL}" does not exist. Use a name from https://aistudio.google.com (safe: gemini-3.8-flash)` : r.status === 400 || r.status === 403 ? 'key is wrong, disabled or blocked. Make a new one at https://aistudio.google.com/apikey' : `${r.status} ${d.error?.message || ''}`.slice(0, 160));
  } catch (e) { bad('Gemini', e.message); }
}
if (empty(E.OPENAI_API_KEY)) skip('ChatGPT (OpenAI)', 'no key (optional, a backup for Free plan)'); else {
  try { const { r } = await get('https://api.openai.com/v1/models', { Authorization: `Bearer ${E.OPENAI_API_KEY}` }); r.ok ? ok('ChatGPT (OpenAI)') : bad('ChatGPT (OpenAI)', r.status === 401 ? 'key is wrong' : `status ${r.status}`); } catch (e) { bad('ChatGPT (OpenAI)', e.message); }
}
if (empty(E.ANTHROPIC_API_KEY)) bad('Claude', 'ANTHROPIC_API_KEY is empty, so the Paid plan has no Claude. Get it at https://console.anthropic.com (add credit first)'); else {
  try { const { r } = await get('https://api.anthropic.com/v1/models', { 'x-api-key': E.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' }); r.ok ? ok('Claude', 'key works (credit is not checked here, look at the console)') : bad('Claude', r.status === 401 ? 'key is wrong' : `status ${r.status}`); } catch (e) { bad('Claude', e.message); }
}

// 4. Razorpay
if (empty(E.RAZORPAY_KEY_ID) || empty(E.RAZORPAY_KEY_SECRET)) bad('Razorpay', 'keys are empty'); else {
  try {
    const { r } = await get('https://api.razorpay.com/v1/orders?count=1', { Authorization: 'Basic ' + Buffer.from(`${E.RAZORPAY_KEY_ID}:${E.RAZORPAY_KEY_SECRET}`).toString('base64') });
    r.ok ? ok('Razorpay', /^rzp_live_/.test(E.RAZORPAY_KEY_ID) ? 'LIVE keys work' : 'TEST keys work (no real money. Switch to rzp_live_ keys to take real payments)') : bad('Razorpay', 'Razorpay rejected the keys. Key ID and Secret must be from the same mode (test or live)');
  } catch (e) { bad('Razorpay', e.message); }
}

// 5. Email OTP
if (empty(E.SMTP_HOST) || empty(E.SMTP_USER)) bad('Email OTP', 'SMTP_HOST / SMTP_USER empty'); else if (empty(E.SMTP_PASS)) bad('Email OTP', 'SMTP_PASS is still the placeholder, so no email can be sent. Gmail: https://myaccount.google.com/apppasswords (16 letters, 2-Step Verification must be ON). This is why OTP does not arrive');
else {
  try {
    const nm = (await import('nodemailer')).default;
    await nm.createTransport({ host: E.SMTP_HOST, port: Number(E.SMTP_PORT) || 587, secure: E.SMTP_PORT === '465', auth: { user: E.SMTP_USER, pass: E.SMTP_PASS } }).verify();
    ok('Email OTP', 'mail server accepted the login');
  } catch (e) { bad('Email OTP', /Invalid login|535|Username and Password/i.test(e.message) ? 'Gmail refused the password. Use an App Password (not your normal password), without spaces' : e.message.slice(0, 160)); }
}

// 6. login: OTP goes to EMAIL for everyone (Email OTP check above). SMS and WhatsApp are not used.
empty(E.ADMIN_EMAIL) ? bad('ADMIN_EMAIL', 'empty') : ok('ADMIN_EMAIL', E.ADMIN_EMAIL);

console.log('\nInnovateYourTest .env check\n');
for (const [s, n, t] of res) console.log(`${s}  ${n.padEnd(18)} ${t}`);
const f = res.filter((x) => x[0] === 'FAIL').length;
console.log(f ? `\n${f} problem${f > 1 ? 's' : ''} to fix. Fix the FAIL lines, then run this again.\n` : '\nAll good. You can start the server.\n');
process.exit(f ? 1 : 0);
