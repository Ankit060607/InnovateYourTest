import crypto from 'crypto';
const k = () => Buffer.from(process.env.ENC_KEY || '', 'hex');
export const enc = (t) => {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', k(), iv);
  const e = Buffer.concat([c.update(t, 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), e].map((b) => b.toString('hex')).join('.');
};
export const dec = (s) => {
  const [iv, tag, e] = s.split('.').map((x) => Buffer.from(x, 'hex'));
  const d = crypto.createDecipheriv('aes-256-gcm', k(), iv); d.setAuthTag(tag);
  return Buffer.concat([d.update(e), d.final()]).toString('utf8');
};
