// Timetable, certificates, reports and the school modules (library, transport, assets, PTM, leave, payslips).
import { useEffect, useState } from 'react';
import { api, getUser, can } from '../api.js';
import { Icon, PageHeader, Table, Select, Field, Loading, Msg, useMsg, Logo, dt, inr, ReasonDialog, monthLabel, MONTHS, useCurriculum } from '../ui.jsx';

function RecList({ kind, title, sub, fields, cols, write, rowActions, owners }) {
  const u = getUser(), [rows, setRows] = useState(null), [f, setF] = useState({}), [owner, setOwner] = useState(''), [m, msg] = useMsg();
  const load = () => api(`/growth/rec/${kind}`).then(setRows).catch((e) => { setRows([]); msg.err(e); });
  useEffect(() => { load(); }, [kind]);   // eslint-disable-line
  const add = async (e) => { e.preventDefault(); try { await api(`/growth/rec/${kind}`, 'POST', { data: f, owner }); setF({}); msg.ok('Saved.'); load(); } catch (x) { msg.err(x); } };
  const del = async (r) => { if (confirm('Delete this entry?')) { await api(`/growth/rec/${kind}/${r._id}`, 'DELETE').catch(msg.err); load(); } };
  const act = async (r, body) => { try { await api(`/growth/rec/${kind}/${r._id}`, 'PATCH', body); load(); } catch (x) { msg.err(x); } };
  if (!rows) return <Loading />;
  const canDel = (r) => kind !== 'payslip' && (u.role === 'institution' || String(r.owner) === String(u._id));
  return (
    <div className="space-y-5"><PageHeader title={title} sub={sub} /><Msg m={m} />
      {write && <form onSubmit={add} className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {owners && <Select label="Staff member" value={owner} onChange={setOwner} options={owners.map((o) => ({ value: o._id, label: o.name }))} placeholder="Choose" />}
        {fields.map(([k, l, t, opts]) => t === 'select' ? <Select key={k} label={l} value={f[k] || ''} onChange={(v) => setF({ ...f, [k]: v })} options={opts} placeholder="Choose" /> : <Field key={k} label={l}><input className="input" type={t || 'text'} value={f[k] || ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} maxLength={300} /></Field>)}
        <div className="flex items-end"><button className="btn w-full">Add</button></div></form>}
      <Table head={[...cols.map((c) => c[1]), 'Status', '']} rows={rows.map((r) => [...cols.map(([k]) => (k === '_who' ? r.ownerName : (r.data[k] ?? '–'))), r.status, <span key="a" className="flex flex-wrap gap-1">{rowActions?.(r, act)}{canDel(r) && <button className="btn-ghost !py-1 !text-rose2" onClick={() => del(r)}>Delete</button>}</span>])} empty="Nothing here yet." /></div>
  );
}
const U = () => getUser();
export const Library = () => <RecList kind="library" title="Library" sub="Books in the school library. Mark a book as issued to a student and back." write={can(U(), 'classes.manage')} fields={[['title', 'Book title'], ['author', 'Author'], ['category', 'Category', 'select', ['Textbook', 'Reference', 'Story book', 'Science', 'Maths', 'History', 'Dictionary', 'Magazine', 'Other']], ['copies', 'Copies', 'number']]} cols={[['title', 'Title'], ['author', 'Author'], ['category', 'Category'], ['copies', 'Copies'], ['issuedTo', 'Issued to']]}
  rowActions={(r, act) => can(U(), 'classes.manage') && (r.status === 'issued' ? <button className="btn-ghost !py-1" onClick={() => act(r, { status: 'open', data: { issuedTo: '' } })}>Return</button> : <button className="btn-ghost !py-1" onClick={() => { const n = prompt('Issue to (student name)'); n && act(r, { status: 'issued', data: { issuedTo: n } }); }}>Issue</button>)} />;
export const Transport = () => <RecList kind="transport" title="Transport" sub="Bus routes, vehicles and drivers." write={can(U(), 'classes.manage')} fields={[['route', 'Route name'], ['vehicleType', 'Vehicle type', 'select', ['Bus', 'Mini bus', 'Van', 'Auto', 'E-rickshaw']], ['vehicle', 'Vehicle number'], ['driver', 'Driver'], ['driverPhone', 'Driver phone'], ['stops', 'Stops'], ['fee', 'Monthly fee (₹)', 'select', ['300', '400', '500', '600', '800', '1000', '1200', '1500', '2000']]]} cols={[['route', 'Route'], ['vehicleType', 'Type'], ['vehicle', 'Vehicle'], ['driver', 'Driver'], ['driverPhone', 'Phone'], ['stops', 'Stops'], ['fee', 'Fee']]} />;
export const Assets = () => <RecList kind="assets" title="Inventory and assets" sub="Furniture, lab equipment, computers and other school property." write={can(U(), 'classes.manage')} fields={[['category', 'Category', 'select', ['Furniture', 'Computer', 'Lab equipment', 'Sports', 'Books', 'Electrical', 'Vehicle', 'Other']], ['item', 'Item'], ['qty', 'Quantity', 'number'], ['location', 'Location', 'select', ['Classroom', 'Library', 'Lab', 'Office', 'Store room', 'Playground', 'Staff room', 'Hall']], ['condition', 'Condition', 'select', ['New', 'Good', 'Fair', 'Needs repair', 'Damaged']]]} cols={[['category', 'Category'], ['item', 'Item'], ['qty', 'Qty'], ['location', 'Location'], ['condition', 'Condition']]} />;
export const Ptm = () => { const u = U(), staffish = u.role === 'staff' || u.role === 'institution'; return <RecList kind="ptm" title="Parent-teacher meetings" sub={staffish ? 'Create meeting slots. Parents and students book a place.' : 'Book a place in the next parent-teacher meeting.'} write={can(u, 'notices.post')} fields={[['title', 'Meeting title'], ['date', 'Date', 'date'], ['time', 'Time', 'select', ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00']], ['teacher', 'Teacher or class'], ['slots', 'Places', 'select', ['5', '10', '15', '20', '30', '40', '50']]]} cols={[['title', 'Meeting'], ['date', 'Date'], ['time', 'Time'], ['teacher', 'With'], ['slots', 'Places'], ['bookings', 'Booked by']]}
  rowActions={(r, act) => !staffish && <button className="btn !py-1" onClick={() => act(r, { book: true })}>Book my place</button>} />; };
export const Leave = () => { const u = U(); return <RecList kind="leave" title="Leave" sub={u.role === 'institution' ? 'Approve or reject staff leave requests.' : 'Apply for leave. The admin approves it.'} write={u.role === 'staff'} fields={[['type', 'Leave type', 'select', ['Casual leave', 'Sick leave', 'Earned leave', 'Maternity leave', 'Paternity leave', 'Half day', 'Other']], ['from', 'From', 'date'], ['to', 'To', 'date'], ['reason', 'Reason', 'select', ['Not well', 'Family function', 'Family emergency', 'Personal work', 'Travel', 'Exam or training', 'Other']]]} cols={[['_who', 'Staff'], ['type', 'Type'], ['from', 'From'], ['to', 'To'], ['reason', 'Reason']]}
  rowActions={(r, act) => u.role === 'institution' && r.status === 'pending' && <><button className="btn !py-1" onClick={() => act(r, { status: 'approved' })}>Approve</button><button className="btn-ghost !py-1" onClick={() => act(r, { status: 'rejected' })}>Reject</button></>} />; };
// Payslips: the college admin adds, edits and deletes (a reason is always needed). Staff can only read their own, no Delete button.
export function Payslips() {
  const u = getUser(), admin = u.role === 'institution', [rows, setRows] = useState(null), [staff, setStaff] = useState([]), [m, msg] = useMsg(), [dlg, setDlg] = useState(null);
  const now = new Date(), thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const blank = { owner: '', month: thisMonth, basic: '', allowances: '0', deductions: '0', net: '' };
  const [f, setF] = useState(blank);
  const load = () => api('/growth/rec/payslip').then(setRows).catch((e) => { setRows([]); msg.err(e); });
  useEffect(() => { load(); if (admin) api('/staff?approval=approved').then(setStaff).catch(() => {}); }, []);   // eslint-disable-line
  const n = (v) => Number(v) || 0, auto = n(f.basic) + n(f.allowances) - n(f.deductions);
  const years = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];
  const monthOpts = years.flatMap((y) => MONTHS.map((mm, i) => ({ value: `${y}-${String(i + 1).padStart(2, '0')}`, label: `${mm} ${y}` })));
  const add = async (e) => { e.preventDefault(); try { await api('/growth/rec/payslip', 'POST', { owner: f.owner, data: { month: f.month, basic: f.basic, allowances: f.allowances, deductions: f.deductions, net: f.net } }); setF({ ...blank, owner: f.owner }); msg.ok('Payslip saved.'); load(); } catch (x) { msg.err(x); } };
  if (!rows) return <Loading />;
  const num = (k) => (r) => inr(r.data[k]);
  return (
    <div className="space-y-5"><PageHeader title="Payslips" sub={admin ? 'Only you (the college admin) can add, edit or delete payslips. Every change needs a reason and is saved in the change log.' : 'Your monthly payslips. They are set by the college admin.'} /><Msg m={m} />
      {admin && <form onSubmit={add} className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Select label="Staff member" value={f.owner} onChange={(v) => setF({ ...f, owner: v })} options={staff.map((o) => ({ value: o._id, label: o.name }))} placeholder="Choose staff" />
        <Select label="Month" value={f.month} onChange={(v) => setF({ ...f, month: v })} options={monthOpts} placeholder="Choose month" />
        {[['basic', 'Basic (₹)'], ['allowances', 'Allowances (₹)'], ['deductions', 'Deductions (₹)']].map(([k, l]) => <Field key={k} label={l}><input className="input" type="number" min="0" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} required={k === 'basic'} /></Field>)}
        <Field label={`Net pay (₹), auto = ${inr(auto)}`}><input className="input" type="number" min="0" placeholder={String(auto)} value={f.net} onChange={(e) => setF({ ...f, net: e.target.value })} /></Field>
        <div className="flex items-end"><button className="btn w-full" disabled={!f.owner || !f.month || !f.basic}>Add payslip</button></div>
        <p className="text-xs text-slate-500 sm:col-span-2 lg:col-span-3">Net pay = Basic + Allowances − Deductions. Leave the net box empty to use this automatically.</p></form>}
      <Table head={['Staff', 'Month', 'Basic', 'Allowances', 'Deductions', 'Net pay', 'Status', ...(admin ? [''] : [])]}
        rows={rows.map((r) => [r.ownerName, monthLabel(r.data.month), num('basic')(r), num('allowances')(r), num('deductions')(r), <b key="n">{inr(r.data.net)}</b>, r.status === 'paid' ? <span key="s" className="font-semibold text-mint">paid</span> : r.status,
          ...(admin ? [<span key="a" className="flex flex-wrap gap-1"><button className="btn-ghost !py-1" onClick={() => setDlg({ t: 'edit', r, d: { ...r.data } })}>Edit</button>{r.status !== 'paid' && <button className="btn-ghost !py-1" onClick={() => setDlg({ t: 'paid', r })}>Mark paid</button>}<button className="btn-ghost !py-1 !text-rose2" onClick={() => setDlg({ t: 'del', r })}>Delete</button></span>] : [])])} empty="No payslips yet." />
      {dlg?.t === 'edit' && <ReasonDialog kind="payslip" title={`Edit payslip: ${dlg.r.ownerName}, ${monthLabel(dlg.r.data.month)}`} confirmLabel="Save changes" onClose={() => setDlg(null)}
        onConfirm={async (reason) => { await api(`/growth/rec/payslip/${dlg.r._id}`, 'PATCH', { data: { basic: dlg.d.basic, allowances: dlg.d.allowances, deductions: dlg.d.deductions, net: dlg.d.net }, reason }); setDlg(null); msg.ok('Payslip updated.'); load(); }}>
        <div className="grid grid-cols-2 gap-3">{[['basic', 'Basic (₹)'], ['allowances', 'Allowances (₹)'], ['deductions', 'Deductions (₹)'], ['net', 'Net pay (₹)']].map(([k, l]) => <Field key={k} label={l}><input className="input" type="number" min="0" value={dlg.d[k] ?? ''} onChange={(e) => setDlg({ ...dlg, d: { ...dlg.d, [k]: e.target.value, ...(k !== 'net' ? { net: '' } : {}) } })} /></Field>)}</div>
        <p className="text-xs text-slate-500">Leave Net pay empty to calculate it again from Basic + Allowances − Deductions.</p></ReasonDialog>}
      {dlg?.t === 'paid' && <ReasonDialog kind="payslip" title="Mark this payslip as paid" confirmLabel="Mark paid" onClose={() => setDlg(null)} onConfirm={async (reason) => { await api(`/growth/rec/payslip/${dlg.r._id}`, 'PATCH', { status: 'paid', reason }); setDlg(null); load(); }}><p className="text-sm">{dlg.r.ownerName}, {monthLabel(dlg.r.data.month)}, {inr(dlg.r.data.net)}</p></ReasonDialog>}
      {dlg?.t === 'del' && <ReasonDialog kind="payslip" danger title="Delete this payslip?" confirmLabel="Delete payslip" onClose={() => setDlg(null)} onConfirm={async (reason) => { await api(`/growth/rec/payslip/${dlg.r._id}`, 'DELETE', { reason }); setDlg(null); msg.ok('Payslip deleted.'); load(); }}><p className="text-sm">{dlg.r.ownerName}, {monthLabel(dlg.r.data.month)}, net {inr(dlg.r.data.net)}</p></ReasonDialog>}
    </div>
  );
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const TIMES = Array.from({ length: 21 }, (_, i) => { const t = 7 * 60 + i * 30; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; });
export function Timetable() {
  const u = getUser(), [classes, setClasses] = useState([]), [cid, setCid] = useState(u.classId || ''), [rows, setRows] = useState([]), [f, setF] = useState({ day: '1', period: '1' }), [m, msg] = useMsg(), edit = can(u, 'classes.manage');
  useEffect(() => { if (u.role !== 'student') api('/erp/classes').then(setClasses).catch(() => {}); }, []);   // eslint-disable-line
  const load = () => api(`/growth/timetable${cid ? `?classId=${cid}` : ''}`).then(setRows).catch(() => setRows([]));
  useEffect(() => { load(); }, [cid]);   // eslint-disable-line
  const periods = [...new Set(rows.map((r) => r.period))].sort((a, b) => a - b);
  const cur = useCurriculum(), cname = classes.find((c) => c._id === cid)?.name || '', lv = /class\s*(\d{1,2})/i.exec(cname) ? `Class ${/class\s*(\d{1,2})/i.exec(cname)[1]}` : cur && Object.keys(cur.levels).find((k) => cname.toLowerCase().startsWith(k.toLowerCase())), subjectsFor = [...new Set([...(cur && lv && cur.levels[lv] ? Object.keys(cur.levels[lv]) : []), 'Break', 'Games', 'Library', 'Assembly'])];
  const add = async (e) => { e.preventDefault(); try { await api('/growth/timetable', 'POST', { ...f, classId: cid, day: Number(f.day), period: Number(f.period) }); msg.ok('Saved.'); load(); } catch (x) { msg.err(x); } };
  return (
    <div className="space-y-5"><PageHeader title="Timetable" sub="Weekly class timetable." />{u.role !== 'student' && <Select label="Class" value={cid} onChange={setCid} options={classes.map((c) => ({ value: c._id, label: c.name }))} placeholder="Choose class" className="max-w-xs" />}<Msg m={m} />
      {edit && cid && <form onSubmit={add} className="card grid gap-3 sm:grid-cols-3 lg:grid-cols-6"><Select label="Day" value={f.day} onChange={(v) => setF({ ...f, day: v })} options={DAYS.map((d, i) => ({ value: String(i + 1), label: d }))} /><Select label="Period" value={String(f.period)} onChange={(v) => setF({ ...f, period: v })} options={Array.from({ length: 10 }, (_, i) => String(i + 1))} placeholder="Period" /><Select label="Start" value={f.start || ''} onChange={(v) => setF({ ...f, start: v })} options={TIMES} placeholder="Start" /><Select label="End" value={f.end || ''} onChange={(v) => setF({ ...f, end: v })} options={TIMES} placeholder="End" /><Select label="Subject" value={f.subject || ''} onChange={(v) => setF({ ...f, subject: v })} options={subjectsFor} placeholder="Subject" /><div className="flex items-end"><button className="btn w-full" disabled={!f.subject}>Save slot</button></div></form>}
      {!cid ? <p className="text-sm text-slate-500">Choose a class.</p> : <div className="overflow-x-auto rounded-xl border border-line bg-white"><table className="w-full text-sm"><thead className="bg-ink text-white"><tr><th className="px-3 py-2.5 text-left">Period</th>{DAYS.map((d) => <th key={d} className="px-3 py-2.5 text-left">{d}</th>)}</tr></thead><tbody className="divide-y divide-line">
        {periods.map((p) => <tr key={p}><td className="px-3 py-2 font-semibold">{p}</td>{DAYS.map((_, i) => { const x = rows.find((r) => r.period === p && r.day === i + 1); return <td key={i} className="px-3 py-2">{x ? <span>{x.subject}<span className="block text-xs text-slate-500">{x.start && `${x.start}-${x.end}`} {x.teacher}</span>{edit && <button className="text-xs text-rose2 underline" onClick={async () => { await api(`/growth/timetable/${x._id}`, 'DELETE'); load(); }}>remove</button>}</span> : '–'}</td>; })}</tr>)}
        {!periods.length && <tr><td colSpan={7} className="px-3 py-8 text-center text-slate-500">No timetable yet.</td></tr>}</tbody></table></div>}</div>
  );
}

const CERTS = { bonafide: ['Bonafide Certificate', (n, c, s) => `This is to certify that ${n}, of ${c}, is a bonafide student of ${s} in the current academic session. This certificate is issued on request for official purposes.`], character: ['Character Certificate', (n, c, s) => `This is to certify that ${n}, a student of ${c} at ${s}, bears a good moral character. To the best of our knowledge, the conduct of the student has been satisfactory.`], transfer: ['Transfer Certificate', (n, c, s) => `This is to certify that ${n}, a student of ${c} at ${s}, has left the school after clearing all dues. The student is hereby granted a Transfer Certificate.`], merit: ['Certificate of Merit', (n, c, s, extra) => `This certificate is proudly awarded to ${n} of ${c}, ${s}, ${extra || 'for outstanding performance and achievement'}.`] };
export function Certificates() {
  const [cls, setCls] = useState([]), [cid, setCid] = useState(''), [sts, setSts] = useState([]), [sid, setSid] = useState(''), [type, setType] = useState('bonafide'), [extra, setExtra] = useState(''), [school, setSchool] = useState('');
  useEffect(() => { api('/erp/classes').then(setCls); api('/erp/settings').then((s) => setSchool(s.name)).catch(() => {}); }, []);
  useEffect(() => { setSid(''); if (cid) api(`/erp/students?classId=${cid}`).then(setSts); }, [cid]);
  const st = sts.find((s) => s._id === sid), [title, body] = CERTS[type];
  return (
    <div className="space-y-5"><PageHeader title="Certificates" sub="Print bonafide, character, transfer and merit certificates."><button className="btn" disabled={!st} onClick={() => window.print()}><Icon name="print" className="h-4 w-4" />Print</button></PageHeader>
      <div className="no-print grid gap-3 sm:grid-cols-4"><Select label="Class" value={cid} onChange={setCid} options={cls.map((c) => ({ value: c._id, label: c.name }))} placeholder="Choose class" /><Select label="Student" value={sid} onChange={setSid} options={sts.map((s) => ({ value: s._id, label: `${s.name}${s.rollNo ? ` (${s.rollNo})` : ''}` }))} placeholder="Choose student" disabled={!cid} /><Select label="Certificate" value={type} onChange={setType} options={Object.entries(CERTS).map(([k, v]) => ({ value: k, label: v[0] }))} />{type === 'merit' && <Field label="For"><input className="input" placeholder="e.g. winning the maths quiz" onChange={(e) => setExtra(e.target.value)} /></Field>}</div>
      {st && <div className="print-page mx-auto max-w-3xl rounded-lg border-4 border-double border-ink bg-white p-10 text-center"><div className="flex justify-center"><Logo /></div><h2 className="mt-4 font-display text-3xl font-bold">{school}</h2><h1 className="mt-6 font-display text-4xl font-extrabold text-brand">{title}</h1>
        <p className="mx-auto mt-8 max-w-xl text-lg leading-relaxed">{body(st.name, cls.find((c) => c._id === cid)?.name, school, extra)}</p><div className="mt-16 flex justify-between text-sm"><span>Date: {dt(new Date())}</span><span className="border-t border-ink px-8 pt-1">Principal</span></div></div>}</div>
  );
}

export function Reports() {
  const u = getUser(), [cs, setCs] = useState(null), [df, setDf] = useState(null), [m, msg] = useMsg();
  useEffect(() => { if (can(u, 'analytics.view')) api('/growth/reports/class-subject').then(setCs).catch(() => setCs([])); else setCs([]); if (can(u, 'fees.view')) api('/growth/reports/defaulters').then(setDf).catch(() => setDf([])); else setDf([]); }, []);   // eslint-disable-line
  if (!cs || !df) return <Loading />;
  return (
    <div className="space-y-6"><PageHeader title="Reports" sub="Class-wise and subject-wise results, fee defaulters and weekly parent summaries.">{u.role === 'institution' && <button className="btn" onClick={async () => { try { const d = await api('/growth/reports/send-weekly', 'POST'); msg.ok(`Weekly summary emailed for ${d.students} students.`); } catch (e) { msg.err(e); } }}>Send weekly parent summary now</button>}</PageHeader><Msg m={m} />
      <section><h2 className="mb-3 text-lg font-bold">Average marks by class and subject</h2><Table head={['Class', 'Subject', 'Average', 'Entries']} rows={cs.map((x) => [x.class, x.subject, <b key="a" className={x.average < 40 ? 'text-rose2' : x.average >= 70 ? 'text-mint' : ''}>{x.average}%</b>, x.entries])} empty="No marks entered yet." /></section>
      <section><h2 className="mb-3 text-lg font-bold">Fee defaulters (overdue)</h2><Table head={['Student', 'Class', 'Roll no', 'Phone', 'Overdue items', 'Amount due']} rows={df.map((x) => [x.name, x.class, x.rollNo, x.phone && `+${x.phone}`, x.items, <b key="d" className="text-rose2">{inr(x.due)}</b>])} empty="No overdue fees." /></section></div>
  );
}
