// Sends email through any SMTP account (Gmail app password, Zoho, Brevo, SES...). Without SMTP settings nothing is sent
// and the OTP is NOT shown anywhere (the login page reports the error).
let tx;
export const mailReady = () => !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
export async function sendMail(to, subject, text) {
  if (!mailReady()) { console.error(`Mail NOT sent to ${to}: SMTP_HOST / SMTP_USER / SMTP_PASS are not set in .env`); return false; }
  if (!tx) {
    const nodemailer = (await import('nodemailer')).default;
    tx = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT) || 587, secure: process.env.SMTP_PORT === '465', auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }, connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 25000 });
  }
  try { await tx.sendMail({ from: process.env.MAIL_FROM || `InnovateYourTest <${process.env.SMTP_USER}>`, to, subject, text }); }
  catch (e) { tx = null; throw e; }   // build a fresh connection next time
  return true;
}
