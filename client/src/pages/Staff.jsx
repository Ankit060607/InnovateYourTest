import { useEffect, useRef, useState } from 'react';
import { api, withQ } from '../api.js';
import { Icon, PageHeader, Loading, Msg, useMsg, useInstPick, dt } from '../ui.jsx';

const TABS = [['pending', 'Waiting for approval'], ['approved', 'Approved'], ['rejected', 'Declined'], ['all', 'Everyone']];
const BADGE = { pending: 'bg-amber-100 text-amber2', approved: 'bg-mint/15 text-mint', rejected: 'bg-rose2/10 text-rose2' };
const WORD = { pending: 'Waiting', approved: 'Approved', rejected: 'Declined' };

// School/college admin: approve new staff and decide what each person may do.
// Platform admin: the same screen for every school (pick one, or see all).
export default function Staff() {
  const pick = useInstPick(), [list, setList] = useState(null), [cat, setCat] = useState({ perms: [], defaults: [] }), [tab, setTab] = useState('pending'), [open, setOpen] = useState(null), [draft, setDraft] = useState([]), [m, msg] = useMsg();
  const first = useRef(true);
  // On the first load, open the list that matters: people waiting, or everyone if nobody is waiting
  const load = () => api(withQ('/staff', pick.q)).then((l) => { setList(l); if (first.current) { first.current = false; if (!l.some((u) => u.approval === 'pending')) setTab('all'); } });
  useEffect(() => { api('/staff/permissions').then(setCat); }, []);
  useEffect(() => { setList(null); load(); }, [pick.id]);   // eslint-disable-line
  const act = async (u, body, done) => { msg.clear(); try { await api(`/staff/${u._id}`, 'PATCH', body); msg.ok(done); load(); } catch (e) { msg.err(e); } };
  const remove = async (u) => { if (!confirm(`Remove ${u.name} completely? They will have to register again.`)) return; try { await api(`/staff/${u._id}`, 'DELETE'); msg.ok(`${u.name} removed.`); setOpen(null); load(); } catch (e) { msg.err(e); } };
  const toggle = (u) => { if (open === u._id) return setOpen(null); setOpen(u._id); setDraft(u.permissions || []); };
  if (!list) return <Loading />;
  const rows = list.filter((u) => tab === 'all' || u.approval === tab), count = (k) => list.filter((u) => u.approval === k).length;
  const groups = [...new Set(cat.perms.map((p) => p.group))];

  return (
    <div className="space-y-5">
      <PageHeader title="Staff" sub="New staff create their own account, but they cannot log in until you approve them here. You choose what each person is allowed to do." />
      {pick.el}
      <Msg m={m} />
      <div className="flex flex-wrap gap-1 rounded-xl bg-slate-200/70 p-1 sm:w-fit" role="tablist">{TABS.map(([k, l]) => (
        <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold ${tab === k ? 'bg-white shadow-sm' : 'text-slate-600'}`}>
          {l}{k !== 'all' && <span className={`ml-1.5 rounded-full px-1.5 text-xs ${k === 'pending' && count('pending') ? 'bg-rose2 text-white' : 'bg-slate-300/60'}`}>{count(k)}</span>}</button>))}</div>

      {!rows.length && <div className="card text-center text-sm text-slate-500">{tab === 'pending' ? 'No one is waiting for approval.' : 'No staff here yet.'}</div>}
      <ul className="space-y-3">{rows.map((u) => (
        <li key={u._id} className="card !p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 font-semibold">{u.name}<span className={`rounded-full px-2 py-0.5 text-xs font-bold ${BADGE[u.approval]}`}>{WORD[u.approval]}</span></p>
              <p className="text-sm text-slate-600">{u.designation || 'Staff'} · {u.email} · +{u.whatsapp}</p>
              <p className="text-xs text-slate-500">{pick.sa && <>{u.institution} · </>}Requested {dt(u.createdAt)}{u.approvedAt ? ` · Approved ${dt(u.approvedAt)}` : ''}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {u.approval !== 'approved' && <button className="btn !py-1.5" onClick={() => act(u, { approval: 'approved' }, `${u.name} approved. They can log in now.`)}><Icon name="check" className="h-4 w-4" />Approve</button>}
              {u.approval === 'pending' && <button className="btn-ghost !py-1.5 text-rose2" onClick={() => act(u, { approval: 'rejected' }, `${u.name} declined.`)}>Decline</button>}
              {u.approval === 'approved' && <button className="btn-ghost !py-1.5" onClick={() => confirm(`Stop ${u.name} from logging in?`) && act(u, { approval: 'rejected' }, `${u.name} can no longer log in.`)}>Block</button>}
              <button className="btn-ghost !py-1.5" onClick={() => toggle(u)} aria-expanded={open === u._id}>{open === u._id ? 'Close' : 'What they can do'}</button>
            </div>
          </div>
          {open === u._id && (
            <div className="mt-4 border-t border-line pt-4">
              <div className="grid gap-5 sm:grid-cols-2">{groups.map((g) => (
                <fieldset key={g}><legend className="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">{g}</legend>
                  {cat.perms.filter((p) => p.group === g).map((p) => (
                    <label key={p.key} className="flex cursor-pointer items-start gap-2 py-1 text-sm"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand" checked={draft.includes(p.key)} onChange={(e) => setDraft(e.target.checked ? [...draft, p.key] : draft.filter((x) => x !== p.key))} />{p.label}</label>))}
                </fieldset>))}</div>
              <p className="mt-3 text-xs text-slate-500">Only the school or college admin can set Razorpay keys and approve staff. Staff can never do these.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className="btn !py-1.5" onClick={() => act(u, { permissions: draft }, `Permissions saved for ${u.name}.`)}>Save permissions</button>
                <button className="btn-ghost !py-1.5" onClick={() => setDraft(cat.defaults)}>Use recommended set</button>
                <button className="btn-ghost !py-1.5 text-rose2" onClick={() => remove(u)}><Icon name="trash" className="h-4 w-4" />Remove staff</button>
              </div>
            </div>)}
        </li>))}</ul>
    </div>
  );
}
