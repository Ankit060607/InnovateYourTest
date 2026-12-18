import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import LoginsMenu from '../components/LoginsMenu.jsx';
import { api, getUser } from '../api.js';
import { Logo, inr, dt } from '../ui.jsx';
import PayPlans, { perMonth } from '../components/PayPlans.jsx';

const FREE = ['AI practice tests', 'Attendance, marks, fees, notices', 'Chat, groups and video meetings', 'Standard support'];
const PAID = ['Everything in Free', 'Fresh questions written by Premium AI: sharper and exactly at class level', 'Faster, smarter assistant answers', 'Priority support from the admin'];

// Public at /pricing. Inside the app it can be paid by a school/college admin (for the whole college), a student or a self learner (for themselves).
export default function Pricing() {
  const user = getUser(), canBuy = ['institution', 'learner', 'student'].includes(user?.role);
  const [d, setD] = useState(null), [st, setSt] = useState(null);
  const load = () => { api('/billing/plans').then(setD); if (canBuy) api('/billing/status').then(setSt); };
  useEffect(load, []);
  const plans = (d?.plans || []).filter((p) => p.enabled && p.price > 0), monthly = plans.find((p) => p.months === 1), best = plans.length ? Math.min(...plans.map(perMonth)) : 0;
  const body = (
    <div className="space-y-8">
      <div className="text-center"><h1 className="text-3xl font-bold md:text-4xl">Free and Paid plans</h1><p className="mt-2 text-slate-600">Paid gives you questions written by Premium AI. Payment is taken before anything is generated.</p>
        {st?.premium && <p className="mx-auto mt-4 inline-block rounded-full bg-mint/15 px-4 py-1.5 text-sm font-bold text-mint">Paid plan active until {dt(st.expiry)} · {st.daysLeft} {st.daysLeft === 1 ? 'day' : 'days'} left. Buying again adds time after this date.</p>}</div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card"><p className="text-sm font-bold uppercase text-slate-500">Free</p><p className="mt-1 text-3xl font-bold">₹0</p><ul className="mt-4 space-y-2 text-sm">{FREE.map((x) => <li key={x}>✓ {x}</li>)}</ul></div>
        <div className="card border-brand ring-2 ring-brand/20"><p className="text-sm font-bold uppercase text-brand">Paid</p><p className="mt-1 text-3xl font-bold">{plans[0] ? `${inr(monthly ? monthly.price : Math.max(...plans.map(perMonth)))}/month` : 'Plans coming soon'}</p>{plans[0] && best < (monthly ? monthly.price : Infinity) && <p className="mt-1 text-sm font-semibold text-mint">Pay for longer and it drops to {inr(best)}/month</p>}<ul className="mt-4 space-y-2 text-sm">{PAID.map((x) => <li key={x}>✓ {x}</li>)}</ul></div>
      </div>
      {canBuy ? <PayPlans onPaid={load} /> : (
        <>
          {!!plans.length && <div className="grid grid-cols-2 gap-3 md:grid-cols-3">{plans.map((p) => <div key={p.id} className="rounded-xl border border-line bg-white p-4"><p className="text-sm font-semibold text-slate-600">{p.label}</p><p className="mt-1 text-2xl font-bold">{inr(p.price)}</p>{p.months > 1 && <p className="text-xs text-slate-500">{inr(perMonth(p))} per month</p>}</div>)}</div>}
          {d && !plans.length && <p className="text-center text-slate-500">The admin has not published paid plans yet.</p>}
          {!user && <div className="text-center"><Link className="btn" to="/login">Sign in to buy a plan</Link></div>}
        </>)}
    </div>
  );
  if (user) return body;
  return <div className="min-h-screen bg-paper"><header className="flex items-center justify-between px-5 py-4"><Link to="/"><Logo /></Link><div className="flex items-center gap-2"><LoginsMenu align="right" /><Link className="btn-ghost" to="/login">Sign in</Link></div></header><div className="mx-auto max-w-4xl px-5 pb-16 pt-4">{body}</div></div>;
}
