import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Icon, PageHeader, Select, Loading, Notice, Table } from '../ui.jsx';
import { SheetCard } from './Marksheet.jsx';

export default function ClassMarksheets() {
  const [classes, setClasses] = useState(null), [cid, setCid] = useState(''), [sheets, setSheets] = useState(null), [one, setOne] = useState(''), [err, setErr] = useState('');
  useEffect(() => { api('/erp/classes').then(setClasses); }, []);
  useEffect(() => { setSheets(null); setOne(''); if (cid) api(`/erp/marksheet/class/${cid}`).then(setSheets).catch((e) => setErr(e.message)); }, [cid]);
  if (!classes) return <Loading />;
  const show = sheets && (one ? sheets.filter((s) => s.student._id === one) : sheets);
  return (
    <div>
      <PageHeader title="Marksheets" sub="Print one marksheet or the whole class. Each student gets a separate page.">
        {sheets?.length > 0 && <button className="btn" onClick={() => window.print()}><Icon name="print" className="h-4 w-4" />Print {one ? 'marksheet' : 'all'}</button>}
      </PageHeader>
      <div className="no-print mb-5 grid gap-4 sm:grid-cols-2">
        <Select label="Class" value={cid} onChange={setCid} options={classes.map((c) => ({ value: c._id, label: c.name }))} placeholder="Select class" />
        <Select label="Student" value={one} onChange={setOne} options={(sheets || []).map((s) => ({ value: s.student._id, label: `${s.student.rollNo ? s.student.rollNo + '. ' : ''}${s.student.name}` }))} placeholder="All students" disabled={!sheets} />
      </div>
      <Notice kind="err">{err}</Notice>
      {cid && !sheets && !err && <Loading />}
      {sheets && !one && sheets.length > 0 && (
        <div className="no-print mb-6"><Table head={['Rank', 'Roll no', 'Student', 'Total', 'Percentage', 'Grade']} rows={[...sheets].sort((a, b) => (a.rank || 999) - (b.rank || 999)).map((s) => [s.rank || '–', s.student.rollNo, s.student.name, s.max ? `${s.total}/${s.max}` : '–', s.max ? `${s.percent}%` : '–', s.max ? s.grade : '–'])} /></div>)}
      {sheets && !sheets.length && <Notice>No students in this class yet.</Notice>}
      <div className="space-y-6">{show?.map((s) => <SheetCard key={s.student._id} s={s} />)}</div>
    </div>
  );
}
