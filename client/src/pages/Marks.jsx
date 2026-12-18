import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { Icon, PageHeader, Select, Msg, useMsg, Table, Notice, Loading } from '../ui.jsx';

const MAXES = ['10', '20', '25', '30', '40', '50', '60', '70', '80', '100'];
const TEMPLATE = 'rollNo,subject,marks,max\n101,Mathematics,17,20\n102,Mathematics,15,20\n';

// tiny CSV reader (handles quotes)
function csv(text) {
  const rows = []; let row = [], cur = '', q = false;
  for (const ch of text.replace(/\r/g, '') + '\n') {
    if (ch === '"') q = !q; else if (ch === ',' && !q) { row.push(cur.trim()); cur = ''; }
    else if (ch === '\n' && !q) { row.push(cur.trim()); if (row.some(Boolean)) rows.push(row); row = []; cur = ''; } else cur += ch;
  }
  const head = (rows.shift() || []).map((h) => h.toLowerCase().replace(/\s+/g, ''));
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h === 'rollno' || h === 'roll' ? 'rollNo' : h, r[i]])));
}

function Entry({ classes, exams }) {
  const [cid, setCid] = useState(''), [exam, setExam] = useState(''), [subs, setSubs] = useState([]), [sub, setSub] = useState(''), [max, setMax] = useState('');
  const [rows, setRows] = useState(null), [m, msg] = useMsg(), [busy, setBusy] = useState(false);
  useEffect(() => { setSub(''); setSubs([]); if (cid) api(`/erp/subjects?classId=${cid}`).then(setSubs); }, [cid]);
  useEffect(() => {
    setRows(null);
    if (cid && exam && sub) api(`/erp/results/grid?classId=${cid}&exam=${encodeURIComponent(exam)}&subject=${encodeURIComponent(sub)}`).then((d) => { setRows(d.rows); if (d.max) setMax(String(d.max)); }).catch(msg.err);
  }, [cid, exam, sub]);
  const bad = (r) => r.marks !== '' && (Number(r.marks) < 0 || Number(r.marks) > Number(max));
  const upd = (i, v) => setRows(rows.map((r, k) => (k === i ? { ...r, marks: v } : r)));
  async function save() {
    setBusy(true);
    try { const d = await api('/erp/results', 'POST', { exam, subject: sub, max: Number(max), rows: rows.map((r) => ({ studentId: r.studentId, marks: r.marks })) }); msg.ok(`Marks saved for ${d.saved} students.`); }
    catch (e) { msg.err(e); }
    setBusy(false);
  }
  const filled = rows?.filter((r) => r.marks !== '').length || 0;
  return (
    <div className="space-y-5">
      <div className="card grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Select label="Class" value={cid} onChange={setCid} options={classes.map((c) => ({ value: c._id, label: c.name }))} placeholder="Select class" />
        <Select label="Exam" value={exam} onChange={setExam} options={exams} placeholder="Select exam" disabled={!cid} />
        <Select label="Subject" value={sub} onChange={setSub} options={subs} placeholder="Select subject" disabled={!exam} />
        <Select label="Maximum marks" value={max} onChange={setMax} options={MAXES} placeholder="Select" disabled={!sub} />
      </div>
      <Msg m={m} />
      {rows && !rows.length && <Notice>No students in this class yet. Students appear here after they register and choose this class.</Notice>}
      {rows?.length > 0 && (
        <div className="card">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">{exam}, {sub}</h3><p className="text-sm text-slate-500">{filled} of {rows.length} entered</p></div>
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-line text-left text-slate-500"><th className="py-2 pr-3 font-medium">Roll no</th><th className="py-2 pr-3 font-medium">Student</th><th className="py-2 font-medium">Marks{max && ` (out of ${max})`}</th></tr></thead>
            <tbody className="divide-y divide-line">{rows.map((r, i) => (
              <tr key={r.studentId}><td className="py-1.5 pr-3 text-slate-500">{r.rollNo || '–'}</td><td className="py-1.5 pr-3 font-medium">{r.name}</td>
                <td className="py-1.5"><input className={`input !w-28 ${bad(r) ? '!border-rose2' : ''}`} type="number" min="0" max={max || undefined} step="0.5" value={r.marks} aria-label={`Marks for ${r.name}`} onChange={(e) => upd(i, e.target.value)} disabled={!max} />
                  {bad(r) && <span className="ml-2 text-xs text-rose2">More than {max}</span>}</td></tr>))}</tbody></table></div>
          <button className="btn mt-4" onClick={save} disabled={busy || !max || rows.some(bad) || !filled}>{busy ? 'Saving…' : 'Save and publish marks'}</button>
        </div>)}
    </div>
  );
}

function Upload({ exams }) {
  const [exam, setExam] = useState(''), [rows, setRows] = useState([]), [name, setName] = useState(''), [m, msg] = useMsg(), [res, setRes] = useState(null), [busy, setBusy] = useState(false);
  const file = useRef();
  const pick = async (e) => { const f = e.target.files[0]; if (!f) return; setName(f.name); setRes(null); setRows(csv(await f.text())); };
  const template = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([TEMPLATE], { type: 'text/csv' })); a.download = 'marks-template.csv'; a.click(); };
  async function send() {
    setBusy(true);
    try { const d = await api('/erp/results/bulk', 'POST', { exam, rows }); setRes(d); msg.ok(`${d.saved} marks saved.`); } catch (e) { msg.err(e); }
    setBusy(false);
  }
  return (
    <div className="space-y-5">
      <div className="card space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 sm:items-end"><Select label="Exam" value={exam} onChange={setExam} options={exams} placeholder="Select exam" />
          <button className="btn-ghost" onClick={template}><Icon name="file" className="h-4 w-4" />Download CSV template</button></div>
        <p className="text-sm text-slate-600">The file needs 4 columns: <b>rollNo</b> (or <b>email</b>), <b>subject</b>, <b>marks</b>, <b>max</b>. Open it in Excel or Google Sheets and save as CSV.</p>
        <input ref={file} type="file" accept=".csv,text/csv" className="hidden" onChange={pick} />
        <button className="btn-dark" onClick={() => file.current.click()} disabled={!exam}><Icon name="upload" className="h-4 w-4" />{name || 'Choose CSV file'}</button>
      </div>
      <Msg m={m} />
      {!!rows.length && (<>
        <Table head={['Roll no / email', 'Subject', 'Marks', 'Max']} rows={rows.slice(0, 8).map((r) => [r.rollNo || r.email, r.subject, r.marks, r.max])} />
        <p className="text-sm text-slate-500">Showing 8 of {rows.length} rows.</p>
        <button className="btn" onClick={send} disabled={busy || !exam}>{busy ? 'Uploading…' : `Upload ${rows.length} rows to ${exam || 'exam'}`}</button></>)}
      {res?.skipped > 0 && <Notice kind="err">{res.skipped} rows were skipped (no matching student, or marks above max). File row numbers: {res.skippedRows.join(', ')}.</Notice>}
    </div>
  );
}

function Rolls({ classes }) {
  const [cid, setCid] = useState(''), [list, setList] = useState([]), [m, msg] = useMsg();
  useEffect(() => { setList([]); if (cid) api(`/erp/students?classId=${cid}`).then(setList); }, [cid]);
  const save = async (s) => { try { await api(`/erp/students/${s._id}`, 'PATCH', { rollNo: s.rollNo || '' }); msg.ok(`Saved roll number for ${s.name}.`); } catch (e) { msg.err(e); } };
  return (
    <div className="space-y-4">
      <Select label="Class" value={cid} onChange={setCid} options={classes.map((c) => ({ value: c._id, label: c.name }))} placeholder="Select class" className="max-w-xs" />
      <Msg m={m} />
      {!!list.length && <div className="card"><ul className="divide-y divide-line text-sm">{list.map((s, i) => (
        <li key={s._id} className="flex items-center justify-between gap-3 py-2"><span className="font-medium">{s.name}</span>
          <input className="input !w-32" placeholder="Roll no" value={s.rollNo || ''} maxLength={20} onChange={(e) => setList(list.map((x, k) => (k === i ? { ...x, rollNo: e.target.value } : x)))} onBlur={() => save(s)} aria-label={`Roll number of ${s.name}`} /></li>))}</ul></div>}
    </div>
  );
}

export default function Marks() {
  const [classes, setClasses] = useState(null), [exams, setExams] = useState([]), [tab, setTab] = useState('enter');
  useEffect(() => { api('/erp/classes').then(setClasses); api('/erp/exams').then(setExams); }, []);
  if (!classes) return <Loading />;
  return (
    <div>
      <PageHeader title="Enter marks" sub="FA1, FA2, Mid Term, FA3, FA4 and End Term. Marksheets for students update as soon as you save.">
        <div className="flex gap-1 rounded-xl bg-slate-200/70 p-1" role="tablist">{[['enter', 'Type marks'], ['upload', 'Upload CSV'], ['roll', 'Roll numbers']].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold ${tab === k ? 'bg-white shadow-sm' : 'text-slate-600'}`}>{l}</button>)}</div>
      </PageHeader>
      {!classes.length ? <Notice>Add a class first from the Classes and fees page.</Notice> : tab === 'enter' ? <Entry classes={classes} exams={exams} /> : tab === 'upload' ? <Upload exams={exams} /> : <Rolls classes={classes} />}
    </div>
  );
}
