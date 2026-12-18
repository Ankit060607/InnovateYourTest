import { sendMail, mailReady } from './mail.js';
// One OTP, sent by EMAIL to everyone: students, staff, school/college, self learners and the platform admin.
// A correct OTP also verifies the email address. Nothing is ever shown on screen or printed in the server log.
const maskMail = (e) => e.replace(/^(.).*(@.*)$/, '$1•••$2');
export async function deliverOtp(u, code) {
  if (!u.email || !mailReady()) return { sent: [], hint: '' };
  try {
    const ok = await sendMail(u.email, `Your InnovateYourTest OTP is ${code}`, `Your one-time password is ${code}. It works for 5 minutes. Do not share it with anyone.`);
    return ok ? { sent: ['email'], hint: `email ${maskMail(u.email)}` } : { sent: [], hint: '' };
  } catch (e) { console.error('OTP email failed:', e.message); return { sent: [], hint: '' }; }
}
export { mailReady };
