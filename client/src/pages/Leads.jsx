import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { PageHeader, Table, Loading, Msg, useMsg, dt } from '../ui.jsx';

// Platform admin: people who asked for a demo on the website
export default function Leads() {
  const [rows, setRows] = useState(null), [m, msg] = useMsg();
  const load = () => api('/public/leads').then(setRows).catch((x) => { setRows([]); msg.err(x); });
  useEffect(() => { load(); }, []);
  if (!rows) return <Loading />;
  const set = (id, status) => api(`/public/leads/${id}`, 'PATCH', { status }).then(load).catch(msg.err);
  return (
    <div className="space-y-6">
      <PageHeader title="Demo requests" sub="Schools and parents who filled the form on the website." /><Msg m={m} />
      <Table head={['Date', 'Name', 'Phone', 'Email', 'School', 'Message', 'Status']} empty="No requests yet." rows={rows.map((l) => [dt(l.createdAt), <b key="n">{l.name}</b>, <a key="p" className="text-brand underline" href={`tel:${l.phone}`}>{l.phone}</a>, l.email || '–', l.org || '–', <span key="m" className="block max-w-xs whitespace-pre-line">{l.message || '–'}</span>,
        <select key="s" className="input !w-32 !py-1.5" value={l.status} onChange={(e) => set(l._id, e.target.value)} aria-label="Status">{['new', 'contacted', 'closed'].map((x) => <option key={x}>{x}</option>)}</select>])} />
    </div>
  );
}
