import { Fragment, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { Icon, PageHeader, Stat, Table, Select, Loading, Notice, inr, dt } from '../ui.jsx';
import { SheetCard } from './Marksheet.jsx';

export function AdminOverview() {
  const [st, setSt] = useState(null), [ov, setOv] = useState(null);
  useEffect(() => { api('/erp/admin/stats').then(setSt); api('/erp/admin/overview').then(setOv); }, []);
  if (!st || !ov) return <Loading />;
  return (
    <div className="space-y-8">
      <PageHeader title="Platform overview" sub="Everything happening across every school, college and learner." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Schools and colleges" value={st.institutions} /><Stat label="Students" value={st.students} /><Stat label="Self learners" value={st.learners} /><Stat label="Questions in bank" value={ov.questions} />
        <Stat label="Staff" value={st.staff} hint={st.pendingStaff ? `${st.pendingStaff} waiting for approval` : 'all approved'} tone={st.pendingStaff ? 'rose' : 'ink'} /><Stat label="Fees collected" value={inr(st.collected)} tone="mint" /><Stat label="Fees pending" value={inr(st.pending)} tone="rose" /><Stat label="Practice tests taken" value={ov.tests} tone="brand" /><Stat label="Average test score" value={`${ov.avgScore}%`} />
      </div>
      <section><h2 className="mb-3 text-lg font-bold">Most practised subjects</h2>
        <Table head={['Class', 'Subject', 'Tests', 'Average score']} rows={ov.bySubject.map((x) => [x.level, x.subject, x.tests, `${x.avg}%`])} empty="No practice tests taken yet." /></section>
    </div>
  );
}

export function AdminInstitutions() {
  const [rows, setRows] = useState(null), [open, setOpen] = useState(null), [sum, setSum] = useState([]);
  const load = () => api('/erp/admin/institutions').then(setRows);
  useEffect(() => { load(); }, []);
  const toggle = async (i) => { await api(`/erp/admin/institutions/${i._id}`, 'PATCH', { verified: !i.verified }); load(); };
  const view = async (i) => { if (open === i._id) return setOpen(null); setOpen(i._id); setSum([]); setSum(await api(`/erp/admin/institutions/${i._id}/summary`)); };
  if (!rows) return <Loading />;
  return (
    <div>
      <PageHeader title="Schools and colleges" sub="Every institution registered on InnovateYourTest." />
      <div className="overflow-x-auto rounded-xl border border-line bg-white"><table className="w-full text-sm">
        <thead className="bg-ink text-left text-white"><tr>{['Name', 'Type', 'City', 'Students', 'Razorpay', 'Status', ''].map((h) => <th key={h} className="px-3 py-2.5">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">{rows.map((i) => (
          <Fragment key={i._id}>
            <tr><td className="px-3 py-2.5 font-medium">{i.name}</td><td className="px-3 py-2.5 capitalize">{i.type}</td><td className="px-3 py-2.5">{i.district || '–'}</td><td className="px-3 py-2.5">{i.students}</td>
              <td className="px-3 py-2.5">{i.razorpay ? 'Connected' : 'Not set'}</td>
              <td className="px-3 py-2.5"><button className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${i.verified ? 'bg-mint/15 text-mint' : 'bg-slate-100 text-slate-600'}`} onClick={() => toggle(i)}>{i.verified ? 'Verified' : 'Mark verified'}</button></td>
              <td className="whitespace-nowrap px-3 py-2.5"><button className="btn-ghost !py-1" onClick={() => view(i)}>{open === i._id ? 'Close' : 'Fees by class'}</button> <Link className="btn-ghost !py-1" to={`/people?institutionId=${i._id}`}>Students</Link> <Link className="btn-ghost !py-1" to={`/staff?institutionId=${i._id}`}>Staff</Link> <Link className="btn-ghost !py-1" to={`/attendance-log?institutionId=${i._id}`}>Attendance</Link> <Link className="btn-ghost !py-1" to={`/notices?institutionId=${i._id}`}>Notices</Link></td></tr>
            {open === i._id && <tr><td colSpan={7} className="bg-slate-50 p-4"><Table head={['Class', 'Students', 'Total fees', 'Collected', 'Pending', 'Overdue']} rows={sum.map((c) => [c.name, c.students, inr(c.total), inr(c.collected), inr(c.pending), inr(c.overdue)])} empty="No classes yet." /></td></tr>}
          </Fragment>))}
          {!rows.length && <tr><td className="px-3 py-8 text-center text-slate-500" colSpan={7}>No institution has registered yet.</td></tr>}</tbody></table></div>
    </div>
  );
}

export function AdminPeople() {
  const [sp, setSp] = useSearchParams(), [role, setRole] = useState(''), [q, setQ] = useState(''), [d, setD] = useState(null), [sheet, setSheet] = useState(null), [loadingSheet, setLS] = useState(false);
  const iid = sp.get('institutionId') || '';
  useEffect(() => {
    const t = setTimeout(() => api(`/erp/admin/users?${new URLSearchParams({ ...(role && { role }), ...(q && { q }), ...(iid && { institutionId: iid }) })}`).then(setD), 250);
    return () => clearTimeout(t);
  }, [role, q, iid]);
  const plan = async (u) => { await api(`/erp/admin/users/${u._id}`, 'PATCH', { plan: u.plan === 'premium' ? 'free' : 'premium' }); setD({ ...d, rows: d.rows.map((x) => (x._id === u._id ? { ...x, plan: u.plan === 'premium' ? 'free' : 'premium' } : x)) }); };
  const marks = async (u) => { setLS(true); setSheet(await api(`/erp/admin/marksheet/${u._id}`)); setLS(false); setTimeout(() => document.getElementById('sheet')?.scrollIntoView({ behavior: 'smooth' }), 50); };
  return (
    <div className="space-y-5">
      <PageHeader title="Students and learners" sub={d ? `${d.total} people${iid ? ' in this institution' : ''}. Showing the latest 200.` : ''} />
      <div className="grid gap-3 sm:grid-cols-[1fr_200px_auto]">
        <input className="input" placeholder="Search name, email, roll number or school" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        <Select value={role} onChange={setRole} options={[{ value: 'student', label: 'Students' }, { value: 'learner', label: 'Self learners' }, { value: 'institution', label: 'School contacts' }]} placeholder="Everyone" />
        {iid && <button className="btn-ghost" onClick={() => setSp({})}>Clear school filter</button>}
      </div>
      {!d ? <Loading /> : <Table head={['Name', 'Type', 'Class', 'School or college', 'Roll no', 'Email', 'WhatsApp', 'Last active', 'Plan', '']}
        rows={d.rows.map((u) => [<b key="n">{u.name}</b>, u.role, u.programme, u.institution, u.rollNo, u.email, u.whatsapp && `+${u.whatsapp}`, dt(u.lastActive),
          <button key="p" className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${u.plan === 'premium' ? 'bg-mark text-ink' : 'bg-slate-100 text-slate-600'}`} onClick={() => plan(u)} title="Click to switch plan">{u.plan}</button>,
          u.role === 'student' ? <button key="m" className="btn-ghost !py-1" onClick={() => marks(u)}>Marksheet</button> : null])} empty="Nobody matches." />}
      <div id="sheet">{loadingSheet && <Loading />}{sheet && !loadingSheet && <div className="space-y-3"><div className="no-print flex gap-2"><button className="btn" onClick={() => window.print()}><Icon name="print" className="h-4 w-4" />Print</button><button className="btn-ghost" onClick={() => setSheet(null)}>Close</button></div><SheetCard s={sheet} /></div>}</div>
    </div>
  );
}

export function AdminTests() {
  const [l, setL] = useState(null);
  useEffect(() => { api('/erp/admin/attempts').then(setL); }, []);
  if (!l) return <Loading />;
  return (
    <div>
      <PageHeader title="Practice tests" sub="The latest 100 completed tests from all students and learners." />
      <Table head={['When', 'Name', 'School', 'Class', 'Subject', 'Chapter', 'Questions', 'Score']} rows={l.map((a) => [dt(a.at), a.name, a.role === 'learner' ? 'Self learner' : a.institution, a.level, a.subject, a.chapter || 'All', a.questions, <b key={a._id} className={a.score >= 70 ? 'text-mint' : a.score < 40 ? 'text-rose2' : ''}>{a.score}%</b>])} empty="No tests taken yet." />
    </div>
  );
}
