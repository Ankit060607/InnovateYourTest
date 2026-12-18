// Sends the OTP on WhatsApp (Meta Cloud API). Without keys it prints the OTP in the server terminal (testing only).
export async function sendOtp(to, code) {
  const { WHATSAPP_TOKEN: t, WHATSAPP_PHONE_ID: p, WHATSAPP_TEMPLATE: tpl, WHATSAPP_AUTH_TEMPLATE: auth } = process.env;
  if (!t || !p) { console.error('WhatsApp NOT sent: WHATSAPP_TOKEN / WHATSAPP_PHONE_ID are not set in .env'); return false; }
  const components = [{ type: 'body', parameters: [{ type: 'text', text: code }] }];
  if (auth === '1') components.push({ type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: code }] });
  const r = await fetch(`https://graph.facebook.com/v20.0/${p}/messages`, {
    method: 'POST', headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'template', template: { name: tpl || 'innovate_otp', language: { code: 'en' }, components } }),
  });
  if (!r.ok) { console.error(await r.text()); throw new Error('WhatsApp OTP could not be sent'); }
  return true;
}
