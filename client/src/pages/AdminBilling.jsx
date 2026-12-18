import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Loading, Notice, PageHeader, Table, inr, dt } from '../ui.jsx';
import { Picker } from './Login.jsx';

// Platform admin: set the price of every plan, see who has paid
function Razorpay({ onChange }) {
  const [k, setK] = useState(null), [f, setF] = useState({ keyId: '', keySecret: '' }), [msg, setMsg] = useState(null), [busy, setBusy] = useState(false);
  const load = () => api('/billing/razorpay').then(setK);
  useEffect(() => { load(); }, []);
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    try { await api('/billing/razorpay', 'PUT', f); setF({ keyId: '', keySecret: '' }); setMsg({ kind: 'ok', t: 'Razorpay connected. Payments are on.' }); load(); onChange?.(); }
    catch (x) { setMsg({ kind: 'err', t: x.message }); }
    setBusy(false);
  };
  const off = async () => { if (!confirm('Disconnect Razorpay? Colleges will not be able to pay until you connect again.')) return; await api('/billing/razorpay', 'DELETE'); load(); onChange?.(); };
  if (!k) return null;
  return (
    <div className="card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Razorpay account</h2>
        {k.connected ? <span className="rounded-full bg-mint/15 px-3 py-1 text-xs font-bold text-mint">Connected · {k.mode === 'live' ? 'Live mode' : 'Test mode'} · {k.keyId}</span> : <span className="rounded-full bg-rose2/10 px-3 py-1 text-xs font-bold text-rose2">Not connected</span>}
      </div>
      {k.connected && k.mode === 'test' && <Notice>Test mode: no real money moves. Switch to live keys before you take real payments.</Notice>}
      <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
        <label className="block"><span className="label">Key ID</span><input className="input font-mono" placeholder="rzp_live_xxxxxxxxxxxx" value={f.keyId} onChange={(e) => setF({ ...f, keyId: e.target.value })} required autoComplete="off" /></label>
        <label className="block"><span className="label">Key Secret</span><input className="input font-mono" type="password" placeholder="Paste the secret" value={f.keySecret} onChange={(e) => setF({ ...f, keySecret: e.target.value })} required autoComplete="off" /></label>
        <div className="flex flex-wrap gap-2 sm:col-span-2"><button className="btn" disabled={busy}>{busy ? 'Checking with Razorpay…' : k.connected ? 'Replace keys' : 'Connect Razorpay'}</button>{k.source === 'app' && <button type="button" className="btn-ghost" onClick={off}>Disconnect</button>}</div>
      </form>
      {msg && <Notice kind={msg.kind}>{msg.t}</Notice>}
      <details className="rounded-lg bg-slate-50 p-3 text-sm">
        <summary className="cursor-pointer font-semibold">How to get the Razorpay keys (5 steps)</summary>
        <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-slate-700">
          <li>Go to <b>razorpay.com</b> and sign up with your business email and mobile.</li>
          <li>In the Dashboard finish <b>Activation</b>: business type, PAN, bank account, GST if you have it, and the KYC documents. Live payments start after Razorpay approves this.</li>
          <li>Open <b>Account &amp; Settings &rarr; API Keys</b> (top left switch decides Test or Live mode).</li>
          <li>Click <b>Generate Key</b>. Copy the <b>Key ID</b> and download the <b>Key Secret</b> at once. Razorpay shows the secret only one time.</li>
          <li>Paste both above and press <b>Connect Razorpay</b>. We check them with Razorpay and store the secret encrypted. Try a small plan price first in test mode, then replace with live keys.</li>
        </ol>
        <p className="mt-2 text-xs text-slate-500">Money goes to the bank account you added in Razorpay. Needs ENC_KEY in server/.env. You can also put RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server/.env instead.</p>
      </details>
    </div>
  );
}


// Platform admin: a different price for one college, or switch Paid on for a college without online payment
function CollegePrice({ plans }) {
  const [inst, setInst] = useState(null), [vals, setVals] = useState({}), [list, setList] = useState([]), [msg, setMsg] = useState(null), [months, setMonths] = useState('12');
  const load = () => api('/billing/college-prices').then(setList).catch(() => {});
  useEffect(() => { load(); }, []);
  const pick = (i) => { setInst(i || null); const row = list.find((x) => x.institutionId === i?._id); setVals(row?.prices || {}); };
  const save = async () => {
    try { await api('/billing/college-prices', 'PUT', { institutionId: inst._id, prices: vals }); setMsg({ kind: 'ok', t: `Saved. ${inst.name} now sees these prices.` }); load(); } catch (e) { setMsg({ kind: 'err', t: e.message }); }
  };
  const grant = async () => {
    if (!confirm(`Switch Paid ON for ${inst.name} for ${months} month(s)? All its students and staff get Paid.`)) return;
    try { const d = await api('/billing/grant', 'POST', { institutionId: inst._id, months: Number(months) }); setMsg({ kind: 'ok', t: `Paid is active for ${inst.name} till ${dt(d.expiry)}.` }); } catch (e) { setMsg({ kind: 'err', t: e.message }); }
  };
  return (
    <div className="card space-y-3">
      <h2 className="text-lg font-bold">College-wise price</h2>
      <p className="text-sm text-slate-600">Set a special price for one college. Empty box = the common price above. When a college buys Paid, all its students and staff get Paid free until the plan ends.</p>
      <div className="max-w-md"><Picker claimed allowOther={false} onPick={pick} /></div>
      {inst && (<>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{plans.map((p) => (
          <label key={p.id} className="block rounded-xl border border-line p-3"><span className="text-sm font-semibold">{p.label}</span>
            <input type="number" min="0" className="input mt-2" placeholder={`Common price ₹${p.price}`} value={vals[p.id] ?? ''} onChange={(e) => setVals({ ...vals, [p.id]: e.target.value })} /></label>))}</div>
        <div className="flex flex-wrap items-end gap-3">
          <button className="btn" onClick={save}>Save price for {inst.name}</button>
          <label className="text-sm">Activate Paid without payment, months<input type="number" min="1" max="120" className="input ml-2 !w-24" value={months} onChange={(e) => setMonths(e.target.value)} /></label>
          <button className="btn-ghost" onClick={grant}>Activate now</button>
        </div>
      </>)}
      {msg && <Notice kind={msg.kind}>{msg.t}</Notice>}
      {!!list.length && <Table head={['College', ...plans.map((p) => p.label)]} rows={list.map((r) => [r.name, ...plans.map((p) => (r.prices?.[p.id] !== undefined ? inr(r.prices[p.id]) : '–'))])} />}
    </div>
  );
}

export default function AdminBilling() {
  const [plans, setPlans] = useState(null), [pays, setPays] = useState([]), [msg, setMsg] = useState(null), [rz, setRz] = useState(true);
  const load = () => { api('/billing/plans').then((d) => { setPlans(d.plans); setRz(d.payments); }); api('/billing/payments').then(setPays); };
  useEffect(load, []);
  const set = (id, k, v) => setPlans(plans.map((p) => (p.id === id ? { ...p, [k]: v } : p)));
  const save = async () => {
    try { setPlans(await api('/billing/plans', 'PUT', { plans: Object.fromEntries(plans.map((p) => [p.id, { price: p.price, enabled: p.enabled }])) })); setMsg({ kind: 'ok', t: 'Plans saved. Colleges see the new prices now.' }); }
    catch (e) { setMsg({ kind: 'err', t: e.message }); }
  };
  if (!plans) return <Loading />;
  return (
    <div className="space-y-6">
      <PageHeader title="Plans and payments" sub="You set the price. Colleges, students and self learners pay through your Razorpay account." />
      <Razorpay onChange={load} />
      <div className="card space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {plans.map((p) => (
            <div key={p.id} className="rounded-xl border border-line p-3">
              <p className="text-sm font-semibold">{p.label}</p>
              <div className="mt-2 flex items-center gap-2"><span className="text-slate-500">₹</span><input type="number" min="0" className="input" value={p.price} onChange={(e) => set(p.id, 'price', e.target.value)} aria-label={`${p.label} price`} /></div>
              <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={p.enabled} onChange={(e) => set(p.id, 'enabled', e.target.checked)} />Show to buyers</label>
            </div>))}
        </div>
        {msg && <Notice kind={msg.kind}>{msg.t}</Notice>}
        <button className="btn" onClick={save}>Save prices</button>
      </div>
      <CollegePrice plans={plans} />
      <h2 className="text-lg font-bold">Payments received</h2>
      <Table head={['College', 'Plan', 'Amount', 'Paid on', 'Valid till', 'Payment ID', 'Contact']} rows={pays.map((p) => [p.institution || '–', `${p.months} month${p.months > 1 ? 's' : ''}`, inr(p.amount), dt(p.at), dt(p.expiresAt), p.paymentId, `${p.billing?.name || ''} ${p.billing?.phone || ''}`])} empty="No payment yet." />
    </div>
  );
}
