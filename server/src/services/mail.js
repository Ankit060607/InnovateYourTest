// Sends email. Preferred: Brevo HTTPS API (works on hosts that block SMTP, e.g. Render free).
// Fallback: any SMTP account (Gmail app password, Zoho, SES...).
let tx;

const brevoReady = () => !!(process.env.BREVO_API_KEY && process.env.MAIL_FROM);
const smtpReady = () => !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
export const mailReady = () => brevoReady() || smtpReady();

// "InnovateYourTest <you@gmail.com>"  ->  { name, email }
function parseFrom(v) {
  const m = String(v || '').match(/^\s*(.*?)\s*<\s*([^>]+?)\s*>\s*$/);
  return m ? { name: m[1].replace(/^"|"$/g, '') || 'InnovateYourTest', email: m[2] } : { name: 'InnovateYourTest', email: String(v || '').trim() };
}

async function sendViaBrevo(to, subject, text) {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ sender: parseFrom(process.env.MAIL_FROM), to: [{ email: to }], subject, textContent: text }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Brevo ${res.status} ${(await res.text()).slice(0, 300)}`);
  return true;
}

export async function sendMail(to, subject, text) {
  if (!mailReady()) { console.error(`Mail NOT sent to ${to}: set BREVO_API_KEY + MAIL_FROM (or SMTP_HOST / SMTP_USER / SMTP_PASS)`); return false; }
  if (brevoReady()) return sendViaBrevo(to, subject, text);

  if (!tx) {
    const nodemailer = (await import('nodemailer')).default;
    tx = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT) || 587, secure: process.env.SMTP_PORT === '465', auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }, connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 25000 });
  }
  try { await tx.sendMail({ from: process.env.MAIL_FROM || `InnovateYourTest <${process.env.SMTP_USER}>`, to, subject, text }); }
  catch (e) { tx = null; throw e; }
  return true;
}