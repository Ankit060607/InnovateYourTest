import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { PageHeader, Stat, Loading, Notice } from '../ui.jsx';

const tone = (p) => (p >= 70 ? 'bg-mint/20 text-mint' : p >= 50 ? 'bg-amber-100 text-amber-800' : 'bg-rose2/15 text-rose2');

export default function Dashboard() {
  const [o, setO] = useState(null), [cells, setCells] = useState([]), [err, setErr] = useState('');
  useEffect(() => { api('/analytics/overview').then(setO).catch((e) => setErr(e.message)); api('/analytics/heatmap').then(setCells).catch(() => {}); }, []);
  if (err) return <Notice kind="err">{err}</Notice>;
  if (!o) return <Loading />;
  const skills = [...new Set(cells.map((c) => c.skill))], progs = [...new Set(cells.map((c) => c.programme))], get = (s, p) => cells.find((c) => c.skill === s && c.programme === p)?.pct;
  return (
    <div className="space-y-8">
      <PageHeader title="Student analytics" sub="How students are doing in practice tests." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Students enrolled" value={o.enrolled} /><Stat label="Active this week" value={o.activeThisWeek} tone="brand" /><Stat label="Tests taken" value={o.testsTaken} /><Stat label="Average score" value={`${o.avgScore}%`} tone="mint" />
        <Stat label="Strong performers" value={`${o.placementReadyPct}%`} hint="Average 60% or more" /><Stat label="Participation" value={`${o.participationPct}%`} /><Stat label="Need support" value={o.needsSupport} tone="rose" />
      </div>
      <section><h2 className="mb-3 text-lg font-bold">Subject by class (average score)</h2>
        {!skills.length ? <p className="text-sm text-slate-500">No completed tests yet. Ask students to take a practice test.</p> : (
          <div className="overflow-x-auto rounded-xl border border-line bg-white"><table className="w-full text-sm"><thead className="bg-ink text-left text-white"><tr><th className="px-3 py-2.5">Subject</th>{progs.map((p) => <th key={p} className="px-3 py-2.5">{p}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">{skills.map((s) => <tr key={s}><td className="px-3 py-2.5 font-medium">{s}</td>{progs.map((p) => { const v = get(s, p); return <td key={p} className="px-3 py-2"><span className={`inline-block min-w-[3rem] rounded-md px-2 py-1 text-center font-semibold ${v == null ? 'text-slate-400' : tone(v)}`}>{v ?? '–'}</span></td>; })}</tr>)}</tbody></table></div>)}
      </section>
      <section><h2 className="mb-3 text-lg font-bold">Students who need support</h2>
        {!o.flags.length ? <p className="text-sm text-slate-500">No student is flagged right now.</p> : (
          <ul className="divide-y divide-line rounded-xl border border-line bg-white">{o.flags.map((f) => (
            <li key={f._id} className="p-4 text-sm"><b>{f.name}</b> <span className="text-slate-500">{f.programme}</span><ul className="mt-1 list-disc pl-5 text-slate-600">{f.reasons.map((r) => <li key={r}>{r}</li>)}</ul></li>))}</ul>)}
      </section>
    </div>
  );
}
