import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Loading, Notice, PageHeader, tm } from '../ui.jsx';

// College announces a test: every student gets a popup inside the website and an email
export default function AnnounceTest() {
  const [f, setF] = useState({ title: '', subject: '', when: '', note: '' }), [list, setList] = useState(null), [msg, setMsg] = useState(null), [busy, setBusy] = useState(false);
  const load = () => api('/notify/announcements').then(setList);
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    try { const d = await api('/notify/announce-test', 'POST', f); setMsg({ kind: 'ok', t: `Sent to ${d.count} students (popup now, email in the background).` }); setF({ title: '', subject: '', when: '', note: '' }); load(); }
    catch (x) { setMsg({ kind: 'err', t: x.message }); }
    setBusy(false);
  };
  if (!list) return <Loading />;
  return (
    <div className="space-y-6">
      <PageHeader title="Announce a test" sub="All students of your college get a popup in the website and an email." />
      <form onSubmit={submit} className="card grid gap-3 md:grid-cols-2">
        <label className="block"><span className="label">Test name</span><input className="input" required value={f.title} onChange={set('title')} placeholder="Unit Test 2" maxLength={120} /></label>
        <label className="block"><span className="label">Subject</span><input className="input" value={f.subject} onChange={set('subject')} placeholder="Mathematics" maxLength={80} /></label>
        <label className="block"><span className="label">Date and time</span><input type="datetime-local" className="input" value={f.when} onChange={set('when')} /></label>
        <label className="block"><span className="label">Note for students</span><input className="input" value={f.note} onChange={set('note')} placeholder="Chapters 1 to 4" maxLength={400} /></label>
        <div className="md:col-span-2">{msg && <Notice kind={msg.kind === 'ok' ? 'ok' : 'err'}>{msg.t}</Notice>}<button className="btn mt-3" disabled={busy || !f.title.trim()}>{busy ? 'Sending…' : 'Send to all students'}</button></div>
      </form>
      <div className="overflow-x-auto rounded-xl border border-line bg-white"><table className="w-full text-sm">
        <thead className="bg-ink text-left text-white"><tr>{['Test', 'Subject', 'When', 'Students', 'Sent by', 'Sent on'].map((h) => <th key={h} className="px-3 py-2.5">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">{list.map((a) => <tr key={a._id}><td className="px-3 py-2.5 font-medium">{a.title}</td><td className="px-3 py-2.5">{a.subject || '–'}</td><td className="px-3 py-2.5">{a.when ? tm(a.when) : '–'}</td><td className="px-3 py-2.5">{a.count}</td><td className="px-3 py-2.5">{a.byName}</td><td className="px-3 py-2.5">{tm(a.createdAt)}</td></tr>)}
          {!list.length && <tr><td colSpan={6} className="px-3 py-8 text-center text-slate-500">No test announced yet.</td></tr>}</tbody></table></div>
    </div>
  );
}
