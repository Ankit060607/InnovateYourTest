import { useEffect, useState } from 'react';
import { api, getUser } from '../api.js';
import { inr, Notice } from '../ui.jsx';

const loadRzp = () => new Promise((ok, bad) => {
  if (window.Razorpay) return ok();
  const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = ok; s.onerror = () => bad(new Error('Could not load Razorpay. Check your internet.')); document.body.appendChild(s);
});
export const perMonth = (p) => Math.round(p.price / p.months);

// Plan picker + details + Razorpay checkout. Used on the Pricing page and in the "pay first" window.
export default function PayPlans({ plans: given, payments, onPaid }) {
  const user = getUser();
  const [d, setD] = useState(given ? { plans: given, payments } : null), [sel, setSel] = useState(null), [msg, setMsg] = useState(null), [busy, setBusy] = useState(false);
  const [b, setB] = useState({ name: user?.name || '', email: user?.email || '', phone: user?.whatsapp || '', gst: '' });
  useEffect(() => { api('/billing/plans').then(setD); }, []);
  const plans = (d?.plans || given || []).filter((p) => p.enabled && p.price > 0);
  useEffect(() => { if (!sel && plans.length) setSel((plans.find((p) => p.months === 12) || plans[0]).id); }, [plans.length]);

  const start = async (e) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    try {
      const o = await api('/billing/order', 'POST', { planId: sel, billing: b });
      await loadRzp();
      const rz = new window.Razorpay({
        key: o.keyId, amount: o.amount, currency: o.currency, order_id: o.orderId, name: 'InnovateYourTest', description: `Paid plan · ${o.label}`,
        prefill: { name: b.name, email: b.email, contact: b.phone }, theme: { color: '#4f46e5' },
        handler: async (r) => {
          try { await api('/billing/verify', 'POST', { orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature }); setMsg({ ok: true, t: 'Payment received. Your Paid plan is active now.' }); onPaid?.(); }
          catch (x) { setMsg({ ok: false, t: x.message + ' If money was deducted, contact the admin with payment ID ' + r.razorpay_payment_id }); }
          setBusy(false);
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rz.open();
    } catch (x) { setMsg({ ok: false, t: x.message }); setBusy(false); }
  };

  if (d && !plans.length) return <p className="text-center text-slate-500">The admin has not published paid plans yet. Please contact support.</p>;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {plans.map((p) => (
          <button key={p.id} type="button" onClick={() => setSel(p.id)} aria-pressed={sel === p.id} className={`rounded-xl border-2 bg-white p-4 text-left transition ${sel === p.id ? 'border-brand shadow-lg' : 'border-line hover:border-brand/40'}`}>
            <p className="text-sm font-semibold text-slate-600">{p.label}</p><p className="mt-1 text-2xl font-bold">{inr(p.price)}</p>{p.months > 1 && <p className="text-xs text-slate-500">{inr(perMonth(p))} per month</p>}
          </button>))}
      </div>
      <form onSubmit={start} className="card mx-auto max-w-xl space-y-3">
        <h2 className="text-lg font-bold">Your details</h2>
        {[['name', 'Name of person paying', 'text'], ['email', 'Email (receipt goes here)', 'email'], ['phone', 'Mobile number', 'tel'], ['gst', 'GST number (optional)', 'text']].map(([k, l, t]) => <label key={k} className="block"><span className="label">{l}</span><input className="input" type={t} required={k !== 'gst'} value={b[k]} onChange={(e) => setB({ ...b, [k]: e.target.value })} /></label>)}
        {msg && <Notice kind={msg.ok ? 'ok' : 'err'}>{msg.t}</Notice>}
        <button className="btn w-full !py-3" disabled={busy || !sel || !d?.payments}>{busy ? 'Opening payment…' : `Pay ${inr(plans.find((p) => p.id === sel)?.price)} with Razorpay`}</button>
        {d && !d.payments && <p className="text-center text-xs text-slate-500">Online payment is not switched on by the admin yet.</p>}
        <p className="text-center text-xs text-slate-500">UPI, cards, netbanking and wallets. The plan starts as soon as the payment is verified.</p>
      </form>
    </div>
  );
}
