import { useState } from 'react';
import { getUser } from '../api.js';
import PayPlans from '../components/PayPlans.jsx';
import { usePlan, refreshPlan, timeLeft } from '../components/usePlan.js';
import { Loading, Notice, PageHeader, Table, inr } from '../ui.jsx';

const fdt = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '–');
const fd = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '–');

function Row({ k, v, strong }) { return <div className="flex items-baseline justify-between gap-4 border-b border-line py-2.5 last:border-0"><dt className="text-sm text-slate-600">{k}</dt><dd className={`text-right text-sm ${strong ? 'text-base font-bold' : 'font-semibold'}`}>{v}</dd></div>; }

// One window for every role: is Paid on, who paid, when it was bought, when it ends, and the history. Renew from here.
export default function MyPlan() {
  const s = usePlan(), role = getUser()?.role, [buy, setBuy] = useState(false), [done, setDone] = useState('');
  if (!s) return <Loading />;
  const byCollege = s.by === 'college', otherPays = byCollege && role !== 'institution';
  const pct = s.premium && s.totalDays && s.startedAt ? Math.min(100, Math.max(0, Math.round(((Date.now() - +new Date(s.startedAt)) / (+new Date(s.expiry) - +new Date(s.startedAt))) * 100))) : 0;
  const state = s.premium ? (s.expiringSoon ? 'soon' : 'active') : s.expired ? 'ended' : 'free';
  const badge = { active: ['Paid plan active', 'bg-mint/15 text-mint'], soon: ['Ending soon', 'bg-amber-100 text-amber-800'], ended: ['Plan ended', 'bg-rose2/15 text-rose2'], free: ['Free plan', 'bg-slate-100 text-slate-600'] }[state];
  const payer = byCollege ? `Your college${s.collegeName ? `, ${s.collegeName}` : ''}` : 'You';
  const showPay = s.canBuy && (!otherPays || buy);

  return (
    <div className="space-y-6">
      <PageHeader title="My plan" sub="When your Paid plan started, when it ends, and who paid for it." />

      <section className="card space-y-4" aria-live="polite">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-sm font-semibold text-slate-500">Current plan</p><p className="text-3xl font-bold">{s.premium ? 'Paid' : 'Free'}</p></div>
          <span className={`rounded-full px-4 py-1.5 text-sm font-bold ${badge[1]}`}>{badge[0]}</span>
        </div>

        {state === 'soon' && <Notice kind="err">Your plan ends in {timeLeft(s.expiry)}. {s.canBuy ? 'Renew below to keep Premium AI questions.' : 'Ask your college admin to renew.'}</Notice>}
        {state === 'ended' && <Notice kind="err">{byCollege || s.expiredBy === 'college' ? 'Your college plan' : 'Your plan'} ended on {fd(s.expiredAt)}. Premium AI questions are off. If you press Start with Premium AI, the plans open again.</Notice>}
        {done && <Notice kind="ok">{done}</Notice>}

        {s.premium ? (
          <>
            <dl>
              <Row k="Paid by" v={payer} />
              <Row k="Plan started on" v={fdt(s.startedAt)} />
              <Row k="Last bought on" v={fdt(s.boughtAt)} />
              <Row k="Active until" v={fdt(s.expiry)} strong />
              <Row k="Time left" v={`${timeLeft(s.expiry)}`} strong />
            </dl>
            <div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-label="Plan time used" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div className={`h-full transition-all ${state === 'soon' ? 'bg-amber-500' : 'bg-brand'}`} style={{ width: `${pct}%` }} /></div>
              <p className="mt-1.5 text-xs text-slate-500">{pct}% of this plan is used. We remind you {s.remindDays} days before it ends (popup, email and a banner). When it ends, Premium AI questions stop and the plans open again.</p>
            </div>
          </>
        ) : (
          <p className="text-sm text-slate-600">{state === 'ended' ? 'Renew to get Premium AI written questions again.' : 'Free plan: practice tests written by standard AI. Paid plan adds fresh questions written by Premium AI, faster assistant answers and priority support.'}</p>
        )}

        {s.premium && otherPays && <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">Your college has paid, so you do not need to buy anything. When the college plan ends you can buy your own.</p>}
        {!s.canBuy && <p className="text-sm text-slate-500">Plans are bought by the college admin. Ask them if Paid should be switched on or renewed.</p>}
        {s.canBuy && otherPays && !buy && <button className="btn-ghost" onClick={() => setBuy(true)}>Buy my own plan too</button>}
      </section>

      {showPay && (
        <section>
          <h2 className="mb-3 text-xl font-bold">{s.premium ? 'Renew or extend' : state === 'ended' ? 'Renew your plan' : 'Choose a Paid plan'}</h2>
          {s.premium && <p className="mb-4 text-sm text-slate-600">Renewing before the end adds the new months after {fd(s.expiry)}. Nothing is lost.</p>}
          <PayPlans onPaid={async () => { setDone('Payment received. Your Paid plan is active.'); await refreshPlan(); }} />
        </section>)}

      {(role === 'institution' || s.canBuy) && (
        <section>
          <h2 className="mb-3 text-xl font-bold">Plan history</h2>
          <Table head={['Bought on', 'Plan', 'Amount', 'Valid until', 'Payment ID']} rows={(s.history || []).map((h) => [fdt(h.at), h.label, h.amount ? inr(h.amount) : 'Free', fd(h.expiresAt), <span key={h._id} className="font-mono text-xs">{h.paymentId || '–'}</span>])} empty="No purchases yet." />
        </section>)}
    </div>
  );
}
