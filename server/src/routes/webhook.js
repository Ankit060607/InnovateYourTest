// Razorpay webhook: the safety net for payments. If a customer pays but closes the browser before the app can verify the payment,
// Razorpay still calls this address, and the Paid plan (or the paper pack) is switched on anyway.
//
// Set it up once in Razorpay Dashboard > Account & Settings > Webhooks > Add new webhook:
//   URL:     https://YOURDOMAIN/api/razorpay/webhook
//   Secret:  any long text; put the SAME text in RAZORPAY_WEBHOOK_SECRET (Hostinger Environment variables or server/.env)
//   Events:  payment.captured and order.paid
// Fee payments of individual schools use each school's OWN Razorpay account and are verified in the browser as before.
import { Router } from 'express';
import crypto from 'crypto';
import { Payment } from '../models/extra.js';
import { LibPurchase } from '../models/library.js';
import { settlePlanPayment } from './billing.js';

const r = Router();
r.post('/webhook', async (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return res.status(503).json({ error: 'RAZORPAY_WEBHOOK_SECRET is not set' });
  const sig = String(req.headers['x-razorpay-signature'] || ''), raw = req.rawBody;
  if (!raw) return res.status(400).json({ error: 'Empty body' });
  const good = crypto.createHmac('sha256', secret).update(raw).digest('hex');
  if (good.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(good), Buffer.from(sig))) return res.status(400).json({ error: 'Bad signature' });
  try {
    const ev = req.body?.event, pay = req.body?.payload?.payment?.entity;
    if (!['payment.captured', 'order.paid'].includes(ev) || !pay?.order_id || !pay?.id) return res.json({ ok: true, ignored: true });
    const sp = await Payment.findOne({ orderId: pay.order_id });
    if (sp) {
      if (sp.status !== 'paid' && Number(pay.amount) === Math.round(sp.amount * 100)) await settlePlanPayment(sp, String(pay.id));
      return res.json({ ok: true });
    }
    const lp = await LibPurchase.findOne({ orderId: pay.order_id });
    if (lp && lp.status !== 'paid' && Number(pay.amount) === Math.round(lp.amount * 100)) await LibPurchase.updateOne({ _id: lp._id, status: { $ne: 'paid' } }, { status: 'paid', paymentId: String(pay.id) });
    res.json({ ok: true });
  } catch (e) {
    console.error('Razorpay webhook failed:', e.message);
    res.status(500).json({ error: 'Try again' });   // Razorpay retries after a 5xx
  }
});
export default r;
