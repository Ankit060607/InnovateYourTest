import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Icon, PageHeader, Select, Table } from '../ui.jsx';

const YEARS = Array.from({ length: 8 }, (_, i) => String(new Date().getFullYear() - i));

export default function GradeSheet() {
  const [p, setP] = useState(null), [year, setYear] = useState(''), [session, setSession] = useState(''), [show, setShow] = useState(null);
  useEffect(() => { api('/erp/performance/me').then(setP); }, []);
  const gen = () => setShow({ rows: p.courses.filter((c) => String(c.year) === year && c.session === session), term: p.terms.find((t) => String(t.year) === year && t.session === session) });
  return (
    <div className="space-y-6">
      <PageHeader title="Grade sheet" sub="Pick the year and session to see your grade card.">{show && <button className="btn" onClick={() => window.print()}><Icon name="print" className="h-4 w-4" />Print</button>}</PageHeader>
      <div className="no-print card grid items-end gap-4 sm:grid-cols-3">
        <Select label="Academic year" value={year} onChange={setYear} options={YEARS} placeholder="Select year" />
        <Select label="Session" value={session} onChange={setSession} options={['ODD', 'EVEN', 'SUMMER']} placeholder="Select session" />
        <button className="btn" disabled={!year || !session || !p} onClick={gen}>Generate</button>
      </div>
      <div className="overflow-hidden rounded-xl border-2 border-ink bg-white">
        <h2 className="bg-ink p-3 text-center text-xl font-bold text-white">Grade sheet</h2>
        {!show ? <p className="p-16 text-center text-slate-400">Choose year and session to get your grade card.</p> : (
          <div className="space-y-4 p-6"><p className="text-sm"><b>{p.profile.name}</b>, ERP ID {p.profile.erpId || '–'}, {p.profile.programme}</p>
            <Table head={['Code', 'Course title', 'Credits', 'Grade']} rows={show.rows.map((c) => [c.code, c.title, c.credits, c.grade])} empty="No grades for this year and session." />
            {show.term && <p className="text-right font-semibold">SGPA {show.term.sgpa.toFixed(2)}, CGPA till date {p.cgpa}</p>}</div>)}
      </div>
    </div>
  );
}
