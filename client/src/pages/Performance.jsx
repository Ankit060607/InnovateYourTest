import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Table, Loading } from '../ui.jsx';

export default function Performance() {
  const [p, setP] = useState(null);
  useEffect(() => { api('/erp/performance/me').then(setP); }, []);
  if (!p) return <Loading />;
  const pr = p.profile, stats = [['CGPA till the date', p.cgpa], ['Earned credits', p.earned], ['Pending credits', p.pending]];
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between rounded-xl bg-ink p-5 text-white"><h2 className="text-xl font-bold">STUDENT PERFORMANCE INDICES</h2>
        <button className="no-print rounded-md bg-white/20 px-3 py-1.5 text-sm" onClick={() => window.print()}>Print / PDF</button></div>
      <div className="card p-6">
        <h3 className="text-center text-lg font-bold">{pr.name}</h3>
        <dl className="mt-4 grid gap-4 text-sm md:grid-cols-4">{[['ERP ID', pr.erpId], ['Roll no', pr.rollNo], ['Programme', pr.programme], ['Status', pr.status]].map(([k, v]) => <div key={k}><dt className="text-xs uppercase text-slate-500">{k}</dt><dd className="font-medium">{v || '–'}</dd></div>)}</dl>
        <div className="mt-5 grid grid-cols-3 divide-x rounded-lg border border-line text-center">{stats.map(([k, v]) => <div key={k} className="p-4"><p className="text-xs uppercase text-slate-500">{k}</p><p className="text-3xl font-semibold">{v}</p></div>)}</div>
        {!!p.required && <p className="mt-3 text-xs text-slate-500">Credits required for graduation: {p.required}. Pending = required − earned.</p>}
      </div>
      <section><h3 className="mb-2 font-medium">Semester-wise performance</h3>
        <Table head={['#', 'Year', 'Session', 'Semester', 'Credits', 'SGPA']} rows={p.terms.map((t, i) => [i + 1, t.year, t.session, t.semester, t.credits, t.sgpa.toFixed(2)])} empty="No grades published yet." /></section>
      <section><h3 className="mb-2 font-medium">Course-wise detailed status</h3>
        <Table head={['#', 'Year / session', 'Sem', 'Code', 'Course title', 'Bucket', 'Cr.', 'Grade', 'Status']} rows={p.courses.map((c, i) => [i + 1, `${c.year} - ${c.session}`, c.semester, c.code, c.title, c.bucket, c.credits, c.grade, c.grade === 'F' ? 'FAILED' : 'COMPLETED'])} empty="No courses yet." /></section>
    </div>
  );
}
