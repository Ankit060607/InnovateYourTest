import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getUser, can } from '../api.js';
import { PageHeader, Stat, Table, Select, Field, Msg, useMsg, useCurriculum, Loading, ReasonDialog, Notice, inr, dt, tm } from '../ui.jsx';

const FEES = ['Tuition fee', 'Admission fee', 'Registration fee', 'Exam fee', 'Annual charges', 'Development fee', 'Transport fee', 'Library fee', 'Lab fee', 'Computer fee', 'Sports fee', 'Activity fee', 'Hostel fee', 'Uniform', 'Books and stationery', 'Re-exam fee', 'Certificate fee', 'Late fee or fine'];
const AMOUNTS = ['100', '200', '300', '500', '750', '1000', '1500', '2000', '2500', '3000', '5000', '7500', '10000', '15000', '20000', '25000', '50000', '100000'];
const LATE_FIXED = ['50', '100', '200', '300', '500', '1000'], LATE_DAY = ['5', '10', '20', '25', '50', '100'];
const inDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const eom = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().slice(0, 10); };
const QUICK_DUE = [['In 7 days', () => inDays(7)], ['In 15 days', () => inDays(15)], ['In 30 days', () => inDays(30)], ['End of this month', eom], ['In 3 months', () => inDays(90)]];
const SECTIONS = ['A', 'B', 'C', 'D', 'E', 'F'];
const SEMS = ['1', '2', '3', '4', '5', '6', '7', '8'];

export default function InstHome() {
  const cur = useCurriculum(), u = getUser(), admin = u.role === 'institution', ok = (p) => can(u, p);
  const [rows, setRows] = useState(null), [pend, setPend] = useState([]), [cfg, setCfg] = useState({}), [sum, setSum] = useState(null), [m, msg] = useMsg();
  const [cls, setCls] = useState({ level: '', section: '', sem: '' }), [fee, setFee] = useState({ title: '', custom: '', mode: 'class', late: false }), [rz, setRz] = useState({});
  const [studs, setStuds] = useState([]), [picked, setPicked] = useState([]), [mf, setMf] = useState({ classId: '', status: '' }), [mrows, setMrows] = useState(null), [dlg, setDlg] = useState(null), [log, setLog] = useState(null);
  const loadManage = () => { if (admin) api(`/erp/fees/manage?${new URLSearchParams(Object.entries(mf).filter(([, v]) => v))}`).then(setMrows).catch(() => setMrows([])); };
  useEffect(loadManage, [mf.classId, mf.status]);   // eslint-disable-line
  useEffect(() => { setPicked([]); setStuds([]); if (fee.classId && fee.mode === 'students') api(`/erp/students?classId=${fee.classId}`).then(setStuds).catch(() => {}); }, [fee.classId, fee.mode]);
  const load = () => {
    api('/erp/summary').then(setRows).catch(() => setRows([]));
    if (ok('fees.view')) api('/erp/fees/pending').then(setPend).catch(() => {});
    api('/erp/settings').then(setCfg).catch(() => {});
    if (admin) api('/staff/summary').then(setSum).catch(() => {});
  };
  useEffect(load, []);
  // One click = one save. While a save is running, more clicks are ignored. After a successful save the form is emptied (reset).
  const lock = useRef(false), [working, setWorking] = useState(false);
  const go = (fn, reset) => async (e) => { e.preventDefault(); if (lock.current) return; lock.current = true; setWorking(true); msg.clear(); try { const t = await fn(); reset?.(); msg.ok(t); load(); loadManage(); } catch (x) { msg.err(x); } finally { lock.current = false; setWorking(false); } };
  if (!rows || !cur) return <Loading />;
  const tot = (k) => rows.reduce((t, r) => t + r[k], 0), isCollege = cur.college.includes(cls.level);
  const className = cls.level + (isCollege ? (cls.sem ? ` Sem ${cls.sem}` : '') : cls.section ? `-${cls.section}` : '');

  return (
    <div className="space-y-8">
      <PageHeader title={cfg.name || 'Your institution'} sub={admin ? 'Classes, students, staff and fee collection at a glance.' : `Welcome, ${u.name.split(' ')[0]}. The menu shows what your admin has allowed you to do.`} />
      {sum?.pending > 0 && <Link to="/staff" className="flex items-center justify-between rounded-xl border border-amber2/40 bg-amber-50 px-4 py-3 text-sm font-semibold text-ink hover:bg-amber-100"><span>{sum.pending} staff {sum.pending === 1 ? 'member is' : 'members are'} waiting for your approval</span><span className="text-brand underline">Review</span></Link>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Stat label="Classes" value={rows.length} /><Stat label="Students" value={tot('students')} />
        {ok('fees.view') && <><Stat label="Collected" value={inr(tot('collected'))} tone="mint" /><Stat label="Overdue" value={inr(tot('overdue'))} tone="rose" /></>}
        {admin && sum && <><Stat label="Staff" value={sum.active} hint="approved" /><Stat label="Attendance sent today" value={sum.submissions} tone="brand" hint="with camera photo" /><Stat label="Staff checked in today" value={`${sum.checkins} of ${sum.active}`} tone="mint" /></>}</div>
      <Msg m={m} />

      <section><h2 className="mb-3 text-lg font-bold">Classes</h2>
        {ok('fees.view')
          ? <Table head={['Class', 'Students', 'Total fees', 'Collected', 'Pending', 'Overdue']} rows={rows.map((r) => [<b key="n">{r.name}</b>, r.students, inr(r.total), <span key="c" className="text-mint">{inr(r.collected)}</span>, inr(r.pending), <span key="o" className="text-rose2">{inr(r.overdue)}</span>])} empty="No classes yet." />
          : <Table head={['Class', 'Students']} rows={rows.map((r) => [<b key="n">{r.name}</b>, r.students])} empty="No classes yet." />}</section>

      <div className="grid gap-6 lg:grid-cols-2">
        {ok('classes.manage') && <form onSubmit={go(async () => { await api('/erp/classes', 'POST', { name: className }); setCls({ level: '', section: '', sem: '' }); return `${className} added.`; }, () => setCls({ level: '', section: '', sem: '' }))} className="card space-y-3">
          <h3 className="font-bold">Add a class</h3>
          <Select label="Class or course" value={cls.level} onChange={(v) => setCls({ level: v, section: '', sem: '' })} options={[...cur.school, ...cur.college]} placeholder="Select" />
          {cls.level && (isCollege ? <Select label="Semester" value={cls.sem} onChange={(v) => setCls({ ...cls, sem: v })} options={SEMS} placeholder="Select semester" /> : <Select label="Section (optional)" value={cls.section} onChange={(v) => setCls({ ...cls, section: v })} options={SECTIONS} placeholder="No section" />)}
          {cls.level && <p className="text-sm text-slate-600">This will be saved as <b>{className}</b>.</p>}
          <button className="btn" disabled={!cls.level || working}>{working ? 'Saving…' : 'Add class'}</button>
        </form>}

        {ok('fees.manage') && <form onSubmit={go(async () => {
          const body = { classId: fee.classId, mode: fee.mode, studentIds: picked, title: fee.title === 'Other' ? fee.custom : fee.title, amount: Number(fee.amount), dueDate: fee.dueDate, ...(fee.late ? { lateFee: Number(fee.lateFee || 0), lateFeePerDay: Number(fee.lateFeePerDay || 0) } : {}) };
          const d = await api('/erp/fees/assign', 'POST', body); return `Fee added for ${d.invoices} ${d.invoices === 1 ? 'student' : 'students'}.`; }, () => { setFee({ title: '', custom: '', mode: 'class', late: false }); setPicked([]); setStuds([]); })} className="card space-y-3">
          <h3 className="font-bold">Add a fee</h3>
          <Select label="Class" value={fee.classId} onChange={(v) => setFee({ ...fee, classId: v })} options={rows.map((r) => ({ value: r._id, label: r.name }))} placeholder="Select class" />
          <div role="radiogroup" aria-label="Who is this fee for" className="grid grid-cols-2 gap-2">{[['class', 'Whole class'], ['students', 'Selected students']].map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={fee.mode === k} onClick={() => setFee({ ...fee, mode: k })} className={`rounded-lg border-2 px-3 py-2 text-sm font-semibold ${fee.mode === k ? 'border-brand bg-brand/5' : 'border-line'}`}>{l}</button>)}</div>
          {fee.mode === 'students' && (fee.classId ? <div className="max-h-44 overflow-y-auto rounded-lg border border-line p-2 text-sm">
            <label className="flex items-center gap-2 border-b border-line pb-1.5 font-semibold"><input type="checkbox" checked={studs.length > 0 && picked.length === studs.length} onChange={(e) => setPicked(e.target.checked ? studs.map((x) => x._id) : [])} />Select all ({studs.length})</label>
            {studs.map((x) => <label key={x._id} className="flex items-center gap-2 py-1"><input type="checkbox" checked={picked.includes(x._id)} onChange={(e) => setPicked(e.target.checked ? [...picked, x._id] : picked.filter((i) => i !== x._id))} />{x.rollNo ? `${x.rollNo}. ` : ''}{x.name}</label>)}
            {!studs.length && <p className="py-2 text-slate-500">No students in this class.</p>}</div> : <p className="text-sm text-slate-500">Choose a class first.</p>)}
          <Select label="Fee type" value={fee.title} onChange={(v) => setFee({ ...fee, title: v })} options={[...FEES, 'Other']} placeholder="Select fee" />
          {fee.title === 'Other' && <Field label="Fee name"><input className="input" value={fee.custom} onChange={(e) => setFee({ ...fee, custom: e.target.value })} required /></Field>}
          <div className="grid grid-cols-2 gap-3"><Field label="Amount (₹)"><input className="input" type="number" min="1" list="amts" value={fee.amount || ''} onChange={(e) => setFee({ ...fee, amount: e.target.value })} required /><datalist id="amts">{AMOUNTS.map((a) => <option key={a} value={a} />)}</datalist></Field>
            <Field label="Due date"><input className="input" type="date" value={fee.dueDate || ''} onChange={(e) => setFee({ ...fee, dueDate: e.target.value })} required /></Field></div>
          <Select label="Quick due date" value="" onChange={(v) => { const q = QUICK_DUE.find(([l]) => l === v); q && setFee({ ...fee, dueDate: q[1]() }); }} options={QUICK_DUE.map(([l]) => l)} placeholder="Pick a due date quickly" />
          <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={fee.late} onChange={(e) => setFee({ ...fee, late: e.target.checked })} />Charge a late submission fee after the due date</label>
          {fee.late && <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3"><Field label="Late fee once overdue (₹)"><input className="input" type="number" min="0" list="lf" value={fee.lateFee || ''} onChange={(e) => setFee({ ...fee, lateFee: e.target.value })} /><datalist id="lf">{LATE_FIXED.map((a) => <option key={a} value={a} />)}</datalist></Field>
            <Field label="Extra per day (₹)"><input className="input" type="number" min="0" list="ld" value={fee.lateFeePerDay || ''} onChange={(e) => setFee({ ...fee, lateFeePerDay: e.target.value })} /><datalist id="ld">{LATE_DAY.map((a) => <option key={a} value={a} />)}</datalist></Field>
            <p className="col-span-2 text-xs text-slate-500">Example: ₹100 once overdue + ₹10 per extra day. The student sees the late fee added to the amount.</p></div>}
          <button className="btn" disabled={working || !fee.classId || !fee.title || (fee.mode === 'students' && !picked.length)}>{working ? 'Saving…' : fee.mode === 'students' ? `Add fee for ${picked.length} student${picked.length === 1 ? '' : 's'}` : 'Add fee for whole class'}</button>
          {!admin && <p className="text-xs text-slate-500">You can add fees. Only the college admin can edit or delete a fee.</p>}
        </form>}
      </div>

      {admin && <form onSubmit={go(async () => { await api('/erp/settings/razorpay', 'PUT', rz); return 'Razorpay details saved.'; }, () => setRz({}))} className="card max-w-xl space-y-3">
        <h3 className="font-bold">Online fee payment (Razorpay)</h3>
        <p className="text-sm text-slate-600">{cfg.configured ? `Connected with key ${cfg.keyId}. Enter new details to replace them.` : 'Not connected. Students cannot pay online until you add your keys. Find them in Razorpay Dashboard, Account and Settings, API Keys.'}</p>
        <Field label="Key ID"><input className="input" placeholder="rzp_live_… or rzp_test_…" value={rz.keyId || ''} onChange={(e) => setRz({ ...rz, keyId: e.target.value })} required /></Field>
        <Field label="Key secret"><input className="input" type="password" autoComplete="off" value={rz.keySecret || ''} onChange={(e) => setRz({ ...rz, keySecret: e.target.value })} required /></Field>
        <button className="btn" disabled={working}>{working ? 'Saving…' : 'Save Razorpay details'}</button>
      </form>}

      {ok('fees.view') && <section><h2 className="mb-3 text-lg font-bold">Fees not yet paid ({pend.length})</h2>
        <Table head={['Student', 'Class', 'Fee', 'Amount', 'Late fee', 'Due date', 'Added by']} rows={pend.map((i) => [<span key="s"><b>{i.student?.name}</b>{i.student?.rollNo ? <span className="text-slate-500"> · {i.student.rollNo}</span> : ''}</span>, i.student?.programme || '–', i.title, inr(i.amount), i.late ? <b key="l" className="text-rose2">+{inr(i.late)}</b> : '–', <span key="d" className={new Date(i.dueDate) < new Date() ? 'font-semibold text-rose2' : ''}>{dt(i.dueDate)}</span>, i.createdByName || '–'])} empty="No pending fees." /></section>}

      {admin && <section className="space-y-3"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-bold">Manage fees (edit or delete)</h2><p className="text-sm text-slate-600">Only you can change or remove a fee, even if staff added it. A reason is always required and saved in the change log. Paid fees are locked.</p></div>
        <div className="flex flex-wrap gap-2"><Select value={mf.classId} onChange={(v) => setMf({ ...mf, classId: v })} options={rows.map((r) => ({ value: r._id, label: r.name }))} placeholder="All classes" /><Select value={mf.status} onChange={(v) => setMf({ ...mf, status: v })} options={[{ value: 'pending', label: 'Not paid' }, { value: 'paid', label: 'Paid' }]} placeholder="Any status" /></div></div>
        {!mrows ? <Loading /> : <Table head={['Student', 'Class', 'Fee', 'Amount', 'Due date', 'Status', 'Added by', '']} rows={mrows.map((i) => [i.student?.name, i.className, i.title, inr(i.amount), dt(i.dueDate), i.status === 'paid' ? <b key="p" className="text-mint">Paid</b> : 'Not paid', i.createdByName || '–',
          i.status === 'paid' ? <span key="a" className="text-xs text-slate-500">locked</span> : <span key="a" className="flex flex-wrap gap-1"><button className="btn-ghost !py-1" onClick={() => setDlg({ t: 'edit', i, d: { title: i.title, amount: i.amount, dueDate: String(i.dueDate).slice(0, 10), lateFee: i.lateFee || 0, lateFeePerDay: i.lateFeePerDay || 0 } })}>Edit</button><button className="btn-ghost !py-1 !text-rose2" onClick={() => setDlg({ t: 'del', i })}>Delete</button>{i.scope === 'class' && <button className="btn-ghost !py-1 !text-rose2" title="Remove this fee from every student of the class who has not paid" onClick={() => setDlg({ t: 'undo', i })}>Undo for class</button>}</span>])} empty="No fee entries." />}
        <button className="btn-ghost" onClick={() => (log ? setLog(null) : api('/erp/fees/log').then(setLog).catch(msg.err))}>{log ? 'Hide change log' : 'Show change log (who changed what and why)'}</button>
        {log && <Table head={['When', 'By', 'What', 'Item', 'Reason']} rows={log.map((x) => [tm(x.createdAt), x.byName, `${x.kind} ${x.action}`, x.item, x.reason])} empty="No changes yet." />}
        {dlg?.t === 'edit' && <ReasonDialog title={`Edit fee: ${dlg.i.student?.name}`} confirmLabel="Save changes" onClose={() => setDlg(null)} onConfirm={async (reason) => { await api(`/erp/fees/${dlg.i._id}`, 'PATCH', { ...dlg.d, reason }); setDlg(null); msg.ok('Fee updated.'); load(); loadManage(); }}>
          <div className="grid grid-cols-2 gap-3"><Select label="Fee type" value={FEES.includes(dlg.d.title) ? dlg.d.title : ''} onChange={(v) => setDlg({ ...dlg, d: { ...dlg.d, title: v } })} options={FEES} placeholder={dlg.d.title} />
            <Field label="Amount (₹)"><input className="input" type="number" min="1" value={dlg.d.amount} onChange={(e) => setDlg({ ...dlg, d: { ...dlg.d, amount: e.target.value } })} /></Field>
            <Field label="Due date"><input className="input" type="date" value={dlg.d.dueDate} onChange={(e) => setDlg({ ...dlg, d: { ...dlg.d, dueDate: e.target.value } })} /></Field>
            <Field label="Late fee (₹)"><input className="input" type="number" min="0" value={dlg.d.lateFee} onChange={(e) => setDlg({ ...dlg, d: { ...dlg.d, lateFee: e.target.value } })} /></Field>
            <Field label="Late fee per extra day (₹)"><input className="input" type="number" min="0" value={dlg.d.lateFeePerDay} onChange={(e) => setDlg({ ...dlg, d: { ...dlg.d, lateFeePerDay: e.target.value } })} /></Field></div></ReasonDialog>}
        {dlg?.t === 'del' && <ReasonDialog danger title="Delete this fee?" confirmLabel="Delete fee" onClose={() => setDlg(null)} onConfirm={async (reason) => { await api(`/erp/fees/${dlg.i._id}`, 'DELETE', { reason }); setDlg(null); msg.ok('Fee deleted.'); load(); loadManage(); }}><p className="text-sm"><b>{dlg.i.student?.name}</b>, {dlg.i.title}, {inr(dlg.i.amount)}</p></ReasonDialog>}
        {dlg?.t === 'undo' && <ReasonDialog danger title="Undo this fee for the whole class?" confirmLabel="Remove for class" onClose={() => setDlg(null)} onConfirm={async (reason) => { const d = await api('/erp/fees/undo-class', 'POST', { classId: dlg.i.classId, title: dlg.i.title, amount: dlg.i.amount, dueDate: dlg.i.dueDate, reason }); setDlg(null); msg.ok(`Removed ${d.removed} unpaid entries.`); load(); loadManage(); }}><Notice>{dlg.i.title}, {inr(dlg.i.amount)}, due {dt(dlg.i.dueDate)} will be removed from every student of {dlg.i.className} who has not paid it. Paid entries stay.</Notice></ReasonDialog>}
      </section>}
    </div>
  );
}
