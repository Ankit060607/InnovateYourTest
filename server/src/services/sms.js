// OTP by normal SMS (works on any phone, no internet needed). Pick ONE provider in .env: SMS_PROVIDER=2factor | fast2sms | msg91
// India needs a DLT-registered sender and template for SMS. The providers below guide you through it (see SETUP_GUIDE.md).
// Without keys nothing is sent and the OTP is printed in the server terminal (test mode).
export const smsReady = () => {
  const p = (process.env.SMS_PROVIDER || '').toLowerCase();
  return (p === '2factor' && !!process.env.TWOFACTOR_API_KEY) || (p === 'fast2sms' && !!process.env.FAST2SMS_API_KEY) || (p === 'msg91' && !!process.env.MSG91_AUTH_KEY && !!process.env.MSG91_TEMPLATE_ID);
};
const ten = (to) => String(to).replace(/\D/g, '').slice(-10);
async function ok(r, name) { if (!r.ok) { console.error(name, await r.text().catch(() => '')); throw new Error('SMS OTP could not be sent'); } return r; }

export async function sendSms(to, code) {
  if (!smsReady()) { console.error('SMS NOT sent: SMS_PROVIDER and its keys are not set in .env'); return false; }
  const p = process.env.SMS_PROVIDER.toLowerCase();
  if (p === '2factor') {          // https://2factor.in  : GET /API/V1/<key>/SMS/<mobile>/<otp>/<template name>
    const t = process.env.TWOFACTOR_TEMPLATE ? '/' + encodeURIComponent(process.env.TWOFACTOR_TEMPLATE) : '';
    await ok(await fetch(`https://2factor.in/API/V1/${process.env.TWOFACTOR_API_KEY}/SMS/${ten(to)}/${code}${t}`), '2factor');
  } else if (p === 'fast2sms') {   // https://www.fast2sms.com : OTP route
    await ok(await fetch('https://www.fast2sms.com/dev/bulkV2', { method: 'POST', headers: { authorization: process.env.FAST2SMS_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ route: 'otp', variables_values: code, numbers: ten(to) }) }), 'fast2sms');
  } else if (p === 'msg91') {      // https://msg91.com : OTP API v5
    const u = new URL('https://control.msg91.com/api/v5/otp');
    u.search = new URLSearchParams({ template_id: process.env.MSG91_TEMPLATE_ID, mobile: '91' + ten(to), authkey: process.env.MSG91_AUTH_KEY, otp: code }).toString();
    await ok(await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }), 'msg91');
  }
  return true;
}
