import { useEffect, useState } from 'react';
import { api, getUser, can } from '../api.js';
import { Icon, PageHeader, Select, Field, Modal, Msg, useMsg, Loading, Notice, Logo } from '../ui.jsx';
import { PhotoPicker, ProfileSections, Bar } from '../components/StudentForm.jsx';

const SECTIONS = ['A', 'B', 'C', 'D', 'E', 'F'];
const blank = { name: '', rollNo: '', whatsapp: '', email: '', classId: '', section: '', enrolmentNo: '', photo: '', profile: {} };

// One form for adding a student at admission and for editing one later
function StudentModal({ id, classes, fields, onClose, onSaved, onCreated }) {
  const u = getUser(), canEdit = can(u, 'students.edit'), creating = !id;
  const [v, setV] = useState(creating ? blank : null), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { if (id) api(`/students/${id}`).then((s) => setV({ ...s, whatsapp: String(s.whatsapp || '').slice(-10), profile: s.profile || {}, photo: s.photo || '' })).catch((x) => setErr(x.message)); }, [id]);
  if (!v) return <Modal title="Student" onClose={onClose} wide>{err ? <Notice kind="err">{err}</Notice> : <Loading />}</Modal>;
  const ro = !creating && !canEdit, set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const body = { name: v.name, rollNo: v.rollNo, whatsapp: v.whatsapp, email: v.email, classId: v.classId, section: v.section, enrolmentNo: v.enrolmentNo, photo: v.photo, profile: v.profile };
      if (creating) onCreated(await api('/students', 'POST', body)); else { await api(`/students/${id}`, 'PATCH', body); onSaved(); }
    } catch (x) { setErr(x.message); }
    setBusy(false);
  };
  return (
    <Modal title={creating ? 'Add a new student' : `${v.name}${v.studentId ? ` · ${v.studentId}` : ''}`} onClose={onClose} wide>
      <form onSubmit={save} className="space-y-4">
        {creating
          ? <Notice>Fill the first box fully. In the other boxes add only what you know. <b>The student can complete the rest after login</b>, except name, roll number, mobile and email, which only school staff can change.</Notice>
          : <Notice>Profile {v.completeness}% complete. {ro ? 'You can view these details but not change them.' : 'Only you (school staff) can change the locked fields: name, roll number, mobile and email.'}</Notice>}
        <section className="rounded-xl border border-brand/30 bg-brand/5 p-4">
          <h3 className="mb-3 flex items-center gap-2 font-bold"><Icon name="lock" className="h-4 w-4 text-brand" />Admission details (locked for the student)</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Student full name *"><input className="input" value={v.name} onChange={set('name')} required disabled={ro} maxLength={80} /></Field>
            <Field label="Roll number *"><input className="input" value={v.rollNo || ''} onChange={set('rollNo')} required disabled={ro} maxLength={20} /></Field>
            <Field label="Mobile number *"><input className="input" type="tel" inputMode="tel" placeholder="10 digits" value={v.whatsapp} onChange={set('whatsapp')} required disabled={ro} maxLength={13} /></Field>
            <Field label="Email (the login OTP is sent here) *"><input className="input" type="email" value={v.email} onChange={set('email')} required disabled={ro} /></Field>
            <Select label="Class *" value={v.classId} onChange={(x) => setV({ ...v, classId: x })} options={classes.map((c) => ({ value: c._id, label: c.name }))} placeholder={classes.length ? 'Select class' : 'Add a class first'} disabled={ro} />
            <Select label="Section" value={v.section} onChange={(x) => setV({ ...v, section: x })} options={SECTIONS} placeholder="No section" disabled={ro} />
            <Field label="Admission number"><input className="input" value={v.enrolmentNo || ''} onChange={set('enrolmentNo')} disabled={ro} maxLength={30} /></Field>
          </div>
          <div className="mt-4"><PhotoPicker value={v.photo} onChange={(p) => setV({ ...v, photo: p })} onError={setErr} disabled={ro} /></div>
        </section>
        <ProfileSections sections={fields} profile={v.profile} disabled={ro} onChange={(k, x) => setV({ ...v, profile: { ...v.profile, [k]: x } })} />
        <Notice kind="err">{err}</Notice>
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>{ro ? 'Close' : 'Cancel'}</button>{!ro && <button className="btn" disabled={busy || !v.classId}>{busy ? 'Saving…' : creating ? 'Create student account' : 'Save changes'}</button>}</div>
      </form>
    </Modal>
  );
}

// Printed once after a student is created. Hand it to the student or parent.
function Slip({ s, onDone }) {
  return (
    <section className="print-page card border-2 border-brand">
      <div className="flex items-start justify-between gap-3"><Logo /><p className="text-sm font-semibold text-mint">Student created</p></div>
      <p className="mt-4 text-sm text-slate-600">{s.institution}</p>
      <h2 className="text-2xl font-bold">{s.name}</h2><p className="text-sm text-slate-600">{s.className}{s.section ? `-${s.section}` : ''} · Roll no {s.rollNo}</p>
      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-ink p-4 text-white"><dt className="text-xs uppercase tracking-wide text-white/60">Student ID</dt><dd className="mt-1 font-mono text-2xl font-bold tracking-wider">{s.studentId}</dd></div>
        <div className="rounded-xl bg-slate-100 p-4"><dt className="text-xs uppercase tracking-wide text-slate-500">Login email</dt><dd className="mt-1 break-all font-mono text-lg font-bold">{s.email}</dd></div>
      </dl>
      <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm text-slate-700"><li>Open <b>innovateyourtest.com</b> and tap Sign in.</li><li>Enter the login email shown above.</li><li>The OTP comes to the student's email. Enter it.</li><li>Then complete the rest of your profile. Name, roll number, mobile and email can be changed only by the school.</li></ol>
      <div className="no-print mt-4 flex gap-2"><button className="btn" onClick={() => window.print()}><Icon name="print" className="h-4 w-4" />Print slip</button><button className="btn-ghost" onClick={onDone}>Done</button></div>
    </section>
  );
}

export default function Students() {
  const u = getUser(), [classes, setClasses] = useState([]), [fields, setFields] = useState(null), [rows, setRows] = useState(null);
  const [classId, setClassId] = useState(''), [q, setQ] = useState(''), [modal, setModal] = useState(null), [slip, setSlip] = useState(null), [m, msg] = useMsg();
  const load = () => api(`/students?classId=${classId}&q=${encodeURIComponent(q)}`).then(setRows).catch((x) => { setRows([]); msg.err(x); });
  useEffect(() => { api('/erp/classes').then(setClasses).catch(() => {}); api('/students/fields').then((d) => setFields(d.sections)).catch(() => {}); }, []);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [classId, q]);
  if (!fields || !rows) return <Loading />;
  return (
    <div className="space-y-6">
      <PageHeader title="Students" sub="Add students at admission and keep their full records. Students cannot create themselves in your school.">
        {can(u, 'students.create') && <button className="btn" onClick={() => setModal({ id: null })}><Icon name="plus" className="h-4 w-4" />Add student</button>}
      </PageHeader>
      <Msg m={m} />
      {slip && <Slip s={slip} onDone={() => setSlip(null)} />}
      <div className="no-print flex flex-wrap items-end gap-3">
        <Select label="Class" value={classId} onChange={setClassId} options={classes.map((c) => ({ value: c._id, label: c.name }))} placeholder="All classes" className="w-56" />
        <label className="block w-72 max-w-full"><span className="label">Search</span><span className="relative block"><Icon name="search" className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input className="input !pl-9" placeholder="Name, roll no, Student ID or mobile" value={q} onChange={(e) => setQ(e.target.value)} /></span></label>
      </div>
      <div className="no-print overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full text-sm"><thead className="bg-ink text-left text-white"><tr>{['Roll', 'Name', 'Student ID', 'Class', 'Mobile', 'Profile', ''].map((h) => <th key={h} className="whitespace-nowrap px-3 py-2.5 font-semibold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {rows.map((s) => <tr key={s._id} className="even:bg-slate-50/60"><td className="px-3 py-2.5">{s.rollNo || '–'}</td><td className="px-3 py-2.5 font-medium">{s.name}</td><td className="px-3 py-2.5 font-mono text-xs">{s.studentId}</td><td className="px-3 py-2.5">{s.className}</td><td className="px-3 py-2.5">{String(s.whatsapp).slice(-10)}</td><td className="px-3 py-2.5"><Bar value={s.completeness} /></td>
              <td className="px-3 py-2.5 text-right"><button className="font-semibold text-brand hover:underline" onClick={() => setModal({ id: s._id })}>{can(u, 'students.edit') ? 'Open and edit' : 'Open'}</button></td></tr>)}
            {!rows.length && <tr><td colSpan={7} className="px-3 py-10 text-center text-slate-500">No students yet. {can(u, 'students.create') ? 'Press “Add student” to admit the first one.' : ''}</td></tr>}
          </tbody></table>
      </div>
      {modal && <StudentModal id={modal.id} classes={classes} fields={fields} onClose={() => setModal(null)} onSaved={() => { setModal(null); msg.ok('Student saved.'); load(); }} onCreated={(s) => { setModal(null); setSlip(s); load(); window.scrollTo(0, 0); }} />}
    </div>
  );
}
