import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Loading, PageHeader, dt } from '../ui.jsx';

// Platform admin: a new college can log in only after you approve it here
export default function AdminApprovals() {
  const [tab, setTab] = useState('pending'), [rows, setRows] = useState(null), [err, setErr] = useState('');
  const load = () => { setRows(null); api('/approvals?status=' + tab).then(setRows).catch((e) => setErr(e.message)); };
  useEffect(load, [tab]);
  const act = async (u, action) => {
    if (action === 'reject' && !confirm(`Reject ${u.institution}? They will see “Permission not granted” when they try to log in.`)) return;
    try { await api('/approvals/' + u._id, 'PATCH', { action }); load(); } catch (e) { setErr(e.message); }
  };
  return (
    <div className="space-y-4">
      <PageHeader title="Approvals" sub="Verify new schools and colleges. Until you approve, they see “Approval pending” at login." />
      <div className="flex gap-1 rounded-lg bg-slate-100 p-1 text-sm font-semibold sm:w-fit">
        {[['pending', 'Waiting'], ['approved', 'Approved'], ['rejected', 'Rejected']].map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`rounded-md px-4 py-1.5 ${tab === k ? 'bg-white shadow-sm' : 'text-slate-500'}`}>{l}</button>)}
      </div>
      {err && <p role="alert" className="text-sm text-rose2">{err}</p>}
      {!rows ? <Loading /> : !rows.length ? <p className="py-10 text-center text-slate-500">Nothing here.</p> : (
        <div className="grid gap-3 md:grid-cols-2">
          {rows.map((u) => (
            <div key={u._id} className="card space-y-2">
              <div className="flex items-start justify-between gap-2"><div><p className="font-bold">{u.institution}</p><p className="text-xs capitalize text-slate-500">{u.institutionType}{u.district ? ` · ${u.district}` : ''}{u.state ? `, ${u.state}` : ''}</p></div><span className="text-xs text-slate-400">{dt(u.createdAt)}</span></div>
              <p className="text-sm">{u.name} · <a className="text-brand underline" href={`mailto:${u.email}`}>{u.email}</a> · <a className="text-brand underline" href={`tel:+${u.whatsapp}`}>+{u.whatsapp}</a></p>
              <div className="flex gap-2">
                {tab !== 'approved' && <button className="btn !py-1.5" onClick={() => act(u, 'approve')}>Approve</button>}
                {tab !== 'rejected' && <button className="btn-ghost !py-1.5 !text-rose2" onClick={() => act(u, 'reject')}>Reject</button>}
              </div>
            </div>))}
        </div>)}
    </div>
  );
}
